import type { NextFunction, Request, Response } from "express";
import { env } from "../../config/env.js";

import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
} from "./auth.validation.js";

import { registerUser, loginUser, getCurrentUser } from "./auth.service.js";

import {
  refreshSession,
  logoutCurrentSession,
  logoutAllSessions,
  revokeSession,
  getUserSessions,
} from "./auth-session.service.js";

import { AppError } from "../../common/errors/AppError.js";

import {
  REFRESH_TOKEN_COOKIE,
  getRefreshTokenCookieOptions,
} from "../../common/utils/authCookie.js";

type ClientType = "WEB" | "MOBILE";

function getClientType(req: Request): ClientType {
  const clientHeader = req.get("X-Client-Type")?.trim().toLowerCase();

  if (!clientHeader || clientHeader === "web") {
    return "WEB";
  }

  if (clientHeader === "mobile") {
    return "MOBILE";
  }

  throw new AppError("Invalid client type", 400);
}

export async function registerController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = registerSchema.parse(req.body);
    const user = await registerUser(input);

    const {
      verificationEmailSent,
      ...userData
    } = user;

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: {
        user: userData,
        verificationEmailSent,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function loginController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = loginSchema.parse(req.body);
    const clientType = getClientType(req);

    const result = await loginUser(input, {
      clientType,
      userAgent: req.get("user-agent") ?? null,
      ipAddress: req.ip ?? null,
    });

    const { refreshToken, refreshTokenExpiresAt, ...responseData } = result;

    if (clientType === "WEB") {
      res.cookie(
        REFRESH_TOKEN_COOKIE,
        refreshToken,
        getRefreshTokenCookieOptions(
          Math.max(0, refreshTokenExpiresAt.getTime() - Date.now()),
        ),
      );

      res.status(200).json({
        success: true,
        message: "Login successful",
        data: responseData,
      });

      return;
    }

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        ...responseData,
        refreshToken,
        refreshTokenExpiresAt,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function refreshController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const clientType = getClientType(req);

    let refreshToken: string;

    if (clientType === "WEB") {
      // Validate the exact frontend origin for browser refresh requests.
      const origin = req.get("origin");

      if (origin !== env.frontendUrl) {
        throw new AppError("Invalid request origin", 403);
      }

      // Never accept a refresh token from the request body for WEB.
      if (req.body?.refreshToken !== undefined) {
        throw new AppError("Invalid refresh token delivery method", 400);
      }

      refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];

      if (!refreshToken) {
        throw new AppError("Refresh token is required", 401);
      }
    } else {
      // Never accept a refresh token from a cookie for MOBILE.
      if (req.cookies?.[REFRESH_TOKEN_COOKIE]) {
        throw new AppError("Invalid refresh token delivery method", 400);
      }

      const input = refreshTokenSchema.parse(req.body);
      refreshToken = input.refreshToken;
    }

    const result = await refreshSession({
      refreshToken,
      clientType,
    });

    const {
      refreshToken: newRefreshToken,
      refreshTokenExpiresAt,
      ...responseData
    } = result;

    if (clientType === "WEB") {
      res.cookie(
        REFRESH_TOKEN_COOKIE,
        newRefreshToken,
        getRefreshTokenCookieOptions(
          Math.max(0, refreshTokenExpiresAt.getTime() - Date.now()),
        ),
      );

      res.status(200).json({
        success: true,
        message: "Session refreshed successfully",
        data: responseData,
      });

      return;
    }

    res.status(200).json({
      success: true,
      message: "Session refreshed successfully",
      data: {
        ...responseData,
        refreshToken: newRefreshToken,
        refreshTokenExpiresAt,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getMeController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError("Authentication is required", 401);
    }

    const user = await getCurrentUser(req.user.id);

    res.status(200).json({
      success: true,
      message: "Current user retrieved successfully",
      data: { user },
    });
  } catch (error) {
    next(error);
  }
}

export async function logoutController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError("Authentication is required", 401);
    }

    await logoutCurrentSession(req.user.sessionId);

    res.clearCookie(REFRESH_TOKEN_COOKIE, getRefreshTokenCookieOptions(0));

    res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    next(error);
  }
}

export async function logoutAllController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError("Authentication is required", 401);
    }

    await logoutAllSessions(req.user.id);

    res.clearCookie(REFRESH_TOKEN_COOKIE, getRefreshTokenCookieOptions(0));

    res.status(200).json({
      success: true,
      message: "Logged out from all devices successfully",
    });
  } catch (error) {
    next(error);
  }
}

export async function getSessionsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError("Authentication is required", 401);
    }

    const sessions = await getUserSessions(req.user.id);

    const data = sessions.map((session) => ({
      ...session,
      isCurrent: session.id === req.user!.sessionId,
    }));

    res.status(200).json({
      success: true,
      message: "Active sessions retrieved successfully",
      data: { sessions: data },
    });
  } catch (error) {
    next(error);
  }
}

export async function revokeSessionController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError("Authentication is required", 401);
    }

    const { sessionId } = req.params;

    if (typeof sessionId !== "string" || !sessionId.trim()) {
      throw new AppError("Session ID is required", 400);
    }

    await revokeSession(req.user.id, sessionId);

    if (sessionId === req.user.sessionId) {
      res.clearCookie(REFRESH_TOKEN_COOKIE, getRefreshTokenCookieOptions(0));
    }

    res.status(200).json({
      success: true,
      message: "Session revoked successfully",
    });
  } catch (error) {
    next(error);
  }
}
