import { AppError } from "../../common/errors/AppError.js";
import { env } from "../../config/env.js";
import { generateAccessToken } from "../../common/utils/jwt.js";
import {
  generateRefreshToken,
  hashRefreshToken,
} from "../../common/utils/refreshToken.js";
import { prisma } from "../../lib/prisma.js";

type ClientType = "WEB" | "MOBILE";

type RefreshSessionInput = {
  refreshToken: string;
  clientType: ClientType;
};

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export async function refreshSession(input: RefreshSessionInput) {
  const tokenHash = hashRefreshToken(input.refreshToken);
  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    const storedToken = await tx.refreshToken.findUnique({
      where: {
        tokenHash,
      },
      include: {
        session: {
          include: {
            user: {
              select: {
                id: true,
                role: true,
                status: true,
                deletedAt: true,
              },
            },
          },
        },
      },
    });

    if (!storedToken) {
      return { status: "INVALID" as const };
    }

    const session = storedToken.session;

    if (session.clientType !== input.clientType) {
      return { status: "INVALID" as const };
    }

    // A previously consumed token has been reused.
    // Revoke only the session associated with this token.
    if (storedToken.usedAt) {
      await tx.authSession.updateMany({
        where: {
          id: session.id,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
          revokeReason: "REFRESH_TOKEN_REUSE",
        },
      });

      await tx.refreshToken.updateMany({
        where: {
          sessionId: session.id,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });

      return { status: "REUSED" as const };
    }

    if (
      storedToken.revokedAt ||
      storedToken.expiresAt <= now ||
      session.revokedAt ||
      session.expiresAt <= now
    ) {
      return { status: "INVALID" as const };
    }

    const user = session.user;

    if (!user || user.deletedAt || user.status !== "ACTIVE") {
      return { status: "INVALID" as const };
    }

    // Conditional update ensures only one request can consume
    // this refresh token successfully.
    const consumedToken = await tx.refreshToken.updateMany({
      where: {
        id: storedToken.id,
        usedAt: null,
        revokedAt: null,
        expiresAt: {
          gt: now,
        },
      },
      data: {
        usedAt: now,
      },
    });

    if (consumedToken.count !== 1) {
      // Another request may have consumed this token concurrently.
      const latestToken = await tx.refreshToken.findUnique({
        where: {
          id: storedToken.id,
        },
        select: {
          usedAt: true,
        },
      });

      if (latestToken?.usedAt) {
        await tx.authSession.updateMany({
          where: {
            id: session.id,
            revokedAt: null,
          },
          data: {
            revokedAt: now,
            revokeReason: "REFRESH_TOKEN_REUSE",
          },
        });

        await tx.refreshToken.updateMany({
          where: {
            sessionId: session.id,
            revokedAt: null,
          },
          data: {
            revokedAt: now,
          },
        });

        return { status: "REUSED" as const };
      }

      return { status: "INVALID" as const };
    }

    const { token, tokenHash: newTokenHash } = generateRefreshToken();

    const refreshExpiresAt = new Date(
      Math.min(
        now.getTime() + env.refreshTokenTtlDays * DAY_IN_MS,
        session.expiresAt.getTime(),
      ),
    );

    await tx.refreshToken.create({
      data: {
        sessionId: session.id,
        tokenHash: newTokenHash,
        expiresAt: refreshExpiresAt,
      },
    });

    await tx.authSession.update({
      where: {
        id: session.id,
      },
      data: {
        lastUsedAt: now,
      },
    });

    return {
      status: "SUCCESS" as const,
      userId: user.id,
      role: user.role,
      sessionId: session.id,
      refreshToken: token,
      refreshTokenExpiresAt: refreshExpiresAt,
    };
  });

  // Throw only after the transaction commits.
  // This ensures reuse-triggered revocation is preserved.
  if (result.status === "REUSED") {
    throw new AppError(
      "Refresh token reuse detected. Please log in again.",
      401,
    );
  }

  if (result.status !== "SUCCESS") {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  const accessToken = generateAccessToken({
    userId: result.userId,
    role: result.role,
    sid: result.sessionId,
  });

  return {
    accessToken,
    refreshToken: result.refreshToken,
    refreshTokenExpiresAt: result.refreshTokenExpiresAt,
  };
}



export async function logoutCurrentSession(sessionId: string): Promise<void> {
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.authSession.updateMany({
      where: {
        id: sessionId,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
        revokeReason: "USER_LOGOUT",
      },
    });

    await tx.refreshToken.updateMany({
      where: {
        sessionId,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
      },
    });
  });
}

export async function logoutAllSessions(userId: string): Promise<void> {
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    const activeSessions = await tx.authSession.findMany({
      where: {
        userId,
        revokedAt: null,
      },
      select: {
        id: true,
      },
    });

    if (activeSessions.length === 0) return;

    const sessionIds = activeSessions.map((session) => session.id);

    await tx.authSession.updateMany({
      where: {
        id: { in: sessionIds },
        revokedAt: null,
      },
      data: {
        revokedAt: now,
        revokeReason: "USER_LOGOUT_ALL",
      },
    });

    await tx.refreshToken.updateMany({
      where: {
        sessionId: { in: sessionIds },
        revokedAt: null,
      },
      data: {
        revokedAt: now,
      },
    });
  });
}


export async function revokeSession(
  userId: string,
  sessionId: string,
): Promise<void> {
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    const result = await tx.authSession.updateMany({
      where: {
        id: sessionId,
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
        revokeReason: "USER_REVOKED_DEVICE",
      },
    });

    if (result.count === 0) {
      throw new AppError("Session not found or already revoked", 404);
    }

    await tx.refreshToken.updateMany({
      where: {
        sessionId,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
      },
    });
  });
}

export async function getUserSessions(userId: string) {
  return prisma.authSession.findMany({
    where: {
      userId,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    select: {
      id: true,
      deviceName: true,
      userAgent: true,
      ipAddress: true,
      clientType: true,
      createdAt: true,
      lastUsedAt: true,
      expiresAt: true,
    },
    orderBy: {
      lastUsedAt: "desc",
    },
  });
}