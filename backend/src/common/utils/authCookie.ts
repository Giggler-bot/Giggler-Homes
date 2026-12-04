
import type { CookieOptions } from "express";

import { env } from "../../config/env.js";

export const REFRESH_TOKEN_COOKIE = "refreshToken";

export function getRefreshTokenCookieOptions(
  maxAge: number,
): CookieOptions {
  return {
    httpOnly: true,
    secure: env.nodeEnv === "production",
    sameSite: "lax",
    path: "/api/v1/auth",
    maxAge,
  };
}
