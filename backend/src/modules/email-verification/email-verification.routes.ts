import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";
import { validateRequest } from "../../middleware/validateRequest.js";

import {
  resendEmailRateLimiter,
  verifyEmailRateLimiter,
} from "../../middleware/emailVerificationRateLimiter.js";

import {
  sendEmailVerificationCodeController,
  verifyEmailAddressController,
} from "./email-verification.controller.js";

import { verifyEmailSchema } from "./email-verification.validation.js";

const emailVerificationRouter = Router();

emailVerificationRouter.use(authenticate);

emailVerificationRouter.post(
  "/resend",
  resendEmailRateLimiter,
  sendEmailVerificationCodeController,
);

emailVerificationRouter.post(
  "/verify",
  verifyEmailRateLimiter,
  validateRequest(verifyEmailSchema),
  verifyEmailAddressController,
);

export default emailVerificationRouter;
