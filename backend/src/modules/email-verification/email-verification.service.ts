import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

import { env } from "../../config/env.js";
import { AppError } from "../../common/errors/AppError.js";
import { prisma } from "../../lib/prisma.js";

import { sendVerificationCodeEmail } from "../../services/email.service.js";

const CODE_EXPIRY_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

function generateVerificationCode(): string {
  return randomInt(100000, 1000000).toString();
}

function hashVerificationCode(code: string): string {
  return createHmac("sha256", env.emailVerificationSecret)
    .update(code)
    .digest("hex");
}

function compareCodeHashes(
  submittedCode: string,
  storedHash: string,
): boolean {
  const submittedHash = Buffer.from(
    hashVerificationCode(submittedCode),
    "hex",
  );

  const existingHash = Buffer.from(storedHash, "hex");

  return (
    submittedHash.length === existingHash.length &&
    timingSafeEqual(submittedHash, existingHash)
  );
}

/**
 * Generate and send a new email verification code.
 */
export async function sendEmailVerificationCode(
  userId: string,
): Promise<void> {
  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    // Lock the user row so simultaneous resend requests
    // cannot bypass the cooldown.
    const lockedUsers = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "User"
      WHERE "id" = ${userId}
      FOR UPDATE
    `;

    if (lockedUsers.length === 0) {
      throw new AppError("User not found", 404);
    }

    const user = await tx.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        isEmailVerified: true,
        status: true,
      },
    });

    if (!user) {
      throw new AppError("User not found", 404);
    }

    if (user.isEmailVerified) {
      throw new AppError("Email address is already verified", 409);
    }

    if (user.status !== "ACTIVE") {
      throw new AppError("This account cannot request email verification", 403);
    }

    const existingCode = await tx.emailVerificationCode.findUnique({
      where: { userId },
    });

    if (
      existingCode &&
      now.getTime() - existingCode.lastSentAt.getTime() <
        RESEND_COOLDOWN_MS
    ) {
      throw new AppError(
        "Please wait before requesting another verification code",
        429,
      );
    }

    const code = generateVerificationCode();
    const codeHash = hashVerificationCode(code);

    await tx.emailVerificationCode.upsert({
      where: { userId },
      create: {
        userId,
        codeHash,
        expiresAt: new Date(now.getTime() + CODE_EXPIRY_MS),
        lastSentAt: now,
        attempts: 0,
      },
      update: {
        codeHash,
        expiresAt: new Date(now.getTime() + CODE_EXPIRY_MS),
        lastSentAt: now,
        attempts: 0,
      },
    });

    return {
      email: user.email,
      firstName: user.firstName,
      code,
      codeHash,
    };
  });

  try {
    await sendVerificationCodeEmail({
      to: result.email,
      firstName: result.firstName,
      code: result.code,
    });
  } catch (error) {
    // Invalidate this code if delivery fails.
    // The hash condition prevents deleting a newer code
    // created by a concurrent request.
    await prisma.emailVerificationCode.deleteMany({
      where: {
        userId,
        codeHash: result.codeHash,
      },
    });

    throw error;
  }
}

/**
 * Verify a user's submitted email verification code.
 */

export async function verifyEmailAddress(
  userId: string,
  submittedCode: string,
): Promise<void> {
  if (!/^\d{6}$/.test(submittedCode)) {
    throw new AppError("Invalid verification code", 400);
  }

  const result = await prisma.$transaction(async (tx) => {
    const lockedCodes = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "EmailVerificationCode"
      WHERE "userId" = ${userId}
      FOR UPDATE
    `;

    if (lockedCodes.length === 0) {
      return "NOT_FOUND" as const;
    }

    const verification = await tx.emailVerificationCode.findUnique({
      where: { userId },
    });

    if (!verification) {
      return "NOT_FOUND" as const;
    }

    if (verification.expiresAt <= new Date()) {
      await tx.emailVerificationCode.delete({
        where: { userId },
      });

      return "EXPIRED" as const;
    }

    if (verification.attempts >= MAX_ATTEMPTS) {
      return "MAX_ATTEMPTS" as const;
    }

    const isValid = compareCodeHashes(
      submittedCode,
      verification.codeHash,
    );

    if (!isValid) {
      const attempts = verification.attempts + 1;

      await tx.emailVerificationCode.update({
        where: { userId },
        data: { attempts },
      });

      return attempts >= MAX_ATTEMPTS
        ? "MAX_ATTEMPTS" as const
        : "INVALID" as const;
    }

    await tx.user.update({
      where: { id: userId },
      data: { isEmailVerified: true },
    });

    await tx.emailVerificationCode.delete({
      where: { userId },
    });

    return "VERIFIED" as const;
  });

  switch (result) {
    case "NOT_FOUND":
      throw new AppError(
        "No active verification code. Please request a new one",
        400,
      );

    case "EXPIRED":
      throw new AppError(
        "Verification code has expired. Please request a new one",
        400,
      );

    case "MAX_ATTEMPTS":
      throw new AppError(
        "Too many incorrect attempts. Please request a new code",
        429,
      );

    case "INVALID":
      throw new AppError("Invalid verification code", 400);

    case "VERIFIED":
      return;
  }
}

