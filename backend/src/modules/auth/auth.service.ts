import { AppError } from "../../common/errors/AppError.js";
import { generateAccessToken } from "../../common/utils/jwt.js";
import { hashPassword, comparePasswords } from "../../common/utils/password.js";
import { generateRefreshToken } from "../../common/utils/refreshToken.js";
import { env } from "../../config/env.js";
import { prisma } from "../../lib/prisma.js";

import type { RegisterInput, LoginInput } from "./auth.validation.js";

import { sendEmailVerificationCode } from "../email-verification/email-verification.service.js";
import { EmailDeliveryError } from "../../services/email.service.js";

type LoginMetadata = {
  clientType: "WEB" | "MOBILE";
  userAgent: string | null;
  ipAddress: string | null;
};

export async function registerUser(input: RegisterInput) {
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ email: input.email }, { phone: input.phone }],
    },
  });

  if (existingUser) {
    if (existingUser.email === input.email) {
      throw new AppError("User with this email already exists", 409);
    }

    throw new AppError("User with this phone already exists", 409);
  }

  const passwordHash = await hashPassword(input.password);

  const user = await prisma.user.create({
    data: {
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      phone: input.phone,
      passwordHash,
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      isEmailVerified: true,
      isPhoneVerified: true,
      createdAt: true,
    },
  });

  let verificationEmailSent = true;

  try {
    await sendEmailVerificationCode(user.id);
  } catch (error) {
    if (error instanceof EmailDeliveryError) {
      console.error("[EMAIL VERIFICATION DELIVERY FAILED]", error.message);

      verificationEmailSent = false;
    } else {
      throw error;
    }
  }

  return {
    ...user,
    verificationEmailSent,
  };
}

export async function loginUser(input: LoginInput, metadata: LoginMetadata) {
  const user = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
  });

  // Reject unknown or deleted accounts.
  if (!user || user.deletedAt) {
    throw new AppError("Invalid email or password", 401);
  }

  // Verify credentials before revealing account status.
  const isPasswordValid = await comparePasswords(
    input.password,
    user.passwordHash,
  );

  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  // Check account status only after successful authentication.
  if (user.status !== "ACTIVE") {
    throw new AppError("This account is not active", 403);
  }

  const now = new Date();

  const sessionExpiresAt = new Date(
    now.getTime() + env.authSessionTtlDays * 24 * 60 * 60 * 1000,
  );

  const refreshTokenExpiresAt = new Date(
    Math.min(
      now.getTime() + env.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
      sessionExpiresAt.getTime(),
    ),
  );

  const { token, tokenHash } = generateRefreshToken();

  const session = await prisma.$transaction(async (tx) => {
    const createdSession = await tx.authSession.create({
      data: {
        userId: user.id,
        clientType: metadata.clientType,
        userAgent: metadata.userAgent,
        ipAddress: metadata.ipAddress,
        expiresAt: sessionExpiresAt,
      },
    });

    await tx.refreshToken.create({
      data: {
        sessionId: createdSession.id,
        tokenHash,
        expiresAt: refreshTokenExpiresAt,
      },
    });

    return createdSession;
  });

  const accessToken = generateAccessToken({
    userId: user.id,
    role: user.role,
    sid: session.id,
  });

  return {
    accessToken,
    refreshToken: token,
    refreshTokenExpiresAt,
    user: {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
      isEmailVerified: user.isEmailVerified,
      isPhoneVerified: user.isPhoneVerified,
      createdAt: user.createdAt,
    },
  };
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      isEmailVerified: true,
      isPhoneVerified: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new AppError("User account no longer exists", 404);
  }

  return user;
}
