import rateLimit from "express-rate-limit";

export const resendEmailRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,

  keyGenerator: (req) => req.user!.id,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (_req, res) => {
    return res.status(429).json({
      success: false,
      message: "Too many verification email requests. Please try again later.",
    });
  },
});

export const verifyEmailRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,

  keyGenerator: (req) => req.user!.id,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (_req, res) => {
    return res.status(429).json({
      success: false,
      message: "Too many verification attempts. Please try again later.",
    });
  },
});