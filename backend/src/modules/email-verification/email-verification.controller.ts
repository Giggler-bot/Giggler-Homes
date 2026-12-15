import type { Request, Response } from "express";

import {
  sendEmailVerificationCode,
  verifyEmailAddress,
} from "./email-verification.service.js";

export const sendEmailVerificationCodeController = async (
  req: Request,
  res: Response,
) => {
  await sendEmailVerificationCode(req.user!.id);

  return res.status(200).json({
    success: true,
    message: "Verification code sent successfully",
  });
};

export const verifyEmailAddressController = async (
  req: Request,
  res: Response,
) => {
  const { code } = req.body;

  await verifyEmailAddress(req.user!.id, code);

  return res.status(200).json({
    success: true,
    message: "Email address verified successfully",
  });
};