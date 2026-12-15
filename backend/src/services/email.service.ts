import { env } from "../config/env.js";
import { resend } from "../lib/email.js";

type SendEmailParams = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

type SendVerificationCodeEmailParams = {
  to: string;
  firstName: string;
  code: string;
};

export class EmailDeliveryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailDeliveryError";
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Reusable email delivery function.
 * Other email functions should use this function.
 */
export async function sendEmail({
  to,
  subject,
  html,
  text,
}: SendEmailParams): Promise<void> {
  const { error } = await resend.emails.send({
    from: env.emailFrom,
    to,
    subject,
    html,
    text,
  });

  if (error) {
    throw new EmailDeliveryError(`Email delivery failed: ${error.message}`);
  }
}

/**
 * Sends a six-digit email verification code.
 */
export async function sendVerificationCodeEmail({
  to,
  firstName,
  code,
}: SendVerificationCodeEmailParams): Promise<void> {
  const safeFirstName = escapeHtml(firstName);

  const subject = "Verify your Giggler Homes email address";

  const text = `
Hello ${firstName},

Welcome to Giggler Homes!

Your email verification code is: ${code}

This code expires in 10 minutes.

If you did not request this code, you can safely ignore this email.

Giggler Homes
  `.trim();

  const html = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Verify your email</title>
      </head>
      <body style="
        margin: 0;
        padding: 32px 16px;
        background-color: #f5f6f8;
        font-family: Arial, Helvetica, sans-serif;
        color: #1f2937;
      ">
        <div style="
          max-width: 520px;
          margin: 0 auto;
          padding: 32px;
          background-color: #ffffff;
          border-radius: 12px;
        ">
          <h2 style="margin-top: 0;">Welcome to Giggler Homes!</h2>

          <p>Hello ${safeFirstName},</p>

          <p>
            Please use the verification code below to confirm
            your email address.
          </p>

          <div style="
            margin: 28px 0;
            padding: 18px;
            background-color: #f3f4f6;
            border-radius: 8px;
            text-align: center;
            font-size: 32px;
            font-weight: bold;
            letter-spacing: 8px;
          ">
            ${code}
          </div>

          <p>This code expires in <strong>10 minutes</strong>.</p>

          <p style="font-size: 13px; color: #6b7280;">
            If you did not request this code, you can safely ignore
            this email.
          </p>

          <hr style="border: 0; border-top: 1px solid #e5e7eb;" />

          <p style="font-size: 13px; color: #6b7280;">
            Giggler Homes
          </p>
        </div>
      </body>
    </html>
  `;

  await sendEmail({
    to,
    subject,
    html,
    text,
  });
}
