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


type SendOwnershipInvitationEmailParams = {
  to: string;
  invitedName: string | null;
  inviterName: string;
  inviterEmail: string;
  propertyTitle: string;
  invitationUrl: string;
  expiresAt: Date;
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


/**
 * Sends an ownership invitation email.
 */
export async function sendOwnershipInvitationEmail({
  to,
  invitedName,
  inviterName,
  inviterEmail,
  propertyTitle,
  invitationUrl,
  expiresAt,
}: SendOwnershipInvitationEmailParams): Promise<void> {
  const safeName = escapeHtml(invitedName || "there");
  const safeInviterName = escapeHtml(inviterName);
  const safeInviterEmail = escapeHtml(inviterEmail);
  const safePropertyTitle = escapeHtml(propertyTitle);
  const safeInvitationUrl = escapeHtml(invitationUrl);

  const formattedExpiry = expiresAt.toLocaleString("en-GH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Accra",
  });

  const subject = `You're invited to be a co-owner of ${propertyTitle}`;

  const text = `
Hello ${invitedName || "there"},

${inviterName} (${inviterEmail}) has invited you to be associated as an additional owner of the following property on Giggler Homes:

${propertyTitle}

To accept or decline this invitation, visit:

${invitationUrl}

Important:
- You must sign in using the email address this invitation was sent to.
- Your email address must be verified.
- This invitation expires on ${formattedExpiry}.
- Accepting creates an ownership association on Giggler Homes. It does not constitute legal verification of property ownership.

If you were not expecting this invitation, you can safely ignore this email.

Giggler Homes
  `.trim();

  const html = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Property ownership invitation</title>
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
          <h2 style="margin-top: 0;">
            Property ownership invitation
          </h2>

          <p>Hello ${safeName},</p>

          <p>
            <strong>${safeInviterName}</strong>
            (${safeInviterEmail}) has invited you to be associated
            as an additional owner of a property on Giggler Homes.
          </p>

          <div style="
            margin: 24px 0;
            padding: 20px;
            background-color: #f3f4f6;
            border-radius: 8px;
          ">
            <p style="
              margin: 0 0 8px;
              font-size: 13px;
              color: #6b7280;
            ">
              PROPERTY
            </p>

            <h3 style="margin: 0;">
              ${safePropertyTitle}
            </h3>
          </div>

          <p>
            To respond to this invitation, use the button below.
            You will need to sign in using the email address
            this invitation was sent to.
          </p>

          <div style="margin: 28px 0; text-align: center;">
            <a
              href="${safeInvitationUrl}"
              style="
                display: inline-block;
                padding: 14px 28px;
                background-color: #2563eb;
                color: #ffffff;
                text-decoration: none;
                border-radius: 8px;
                font-weight: bold;
              "
            >
              View invitation
            </a>
          </div>

          <p style="font-size: 13px; color: #6b7280;">
            This invitation expires on
            <strong>${escapeHtml(formattedExpiry)}</strong>.
          </p>

          <p style="font-size: 13px; color: #6b7280;">
            Accepting this invitation creates an ownership
            association on Giggler Homes. It does not constitute
            legal verification of property ownership.
          </p>

          <p style="font-size: 13px; color: #6b7280;">
            If you were not expecting this invitation,
            you can safely ignore this email.
          </p>

          <hr style="
            border: 0;
            border-top: 1px solid #e5e7eb;
            margin: 28px 0;
          " />

          <p style="
            font-size: 13px;
            color: #6b7280;
          ">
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


type SendAgencyInvitationEmailParams = {
  to: string;
  invitedName: string | null;
  inviterName: string;
  inviterEmail: string;
  agencyName: string;
  role: "ADMIN" | "AGENT";
  invitationUrl: string;
  expiresAt: Date;
};

export async function sendAgencyInvitationEmail({
  to,
  invitedName,
  inviterName,
  inviterEmail,
  agencyName,
  role,
  invitationUrl,
  expiresAt,
}: SendAgencyInvitationEmailParams): Promise<void> {
  const safeName = escapeHtml(invitedName || "there");
  const safeInviter = escapeHtml(inviterName);
  const safeInviterEmail = escapeHtml(inviterEmail);
  const safeAgency = escapeHtml(agencyName);
  const safeRole = escapeHtml(role);
  const safeUrl = escapeHtml(invitationUrl);

  const expiry = expiresAt.toLocaleString("en-GH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Accra",
  });

  await sendEmail({
    to,
    subject: `You're invited to join ${agencyName} on Giggler Homes`,
    text: `
Hello ${invitedName || "there"},

${inviterName} (${inviterEmail}) has invited you to join ${agencyName} as an ${role}.

View your invitation:
${invitationUrl}

You must sign in using the email address this invitation was sent to, and your email must be verified.

This invitation expires on ${expiry}.

If you were not expecting this invitation, you can ignore this email.

Giggler Homes
    `.trim(),
    html: `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Agency invitation</title>
        </head>
        <body style="margin:0;padding:32px 16px;background:#f5f6f8;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
          <div style="max-width:520px;margin:0 auto;padding:32px;background:#ffffff;border-radius:12px;">
            <h2>Agency invitation</h2>
            <p>Hello ${safeName},</p>
            <p><strong>${safeInviter}</strong> (${safeInviterEmail}) has invited you to join:</p>
            <div style="padding:20px;background:#f3f4f6;border-radius:8px;">
              <h3>${safeAgency}</h3>
              <p>Agency role: <strong>${safeRole}</strong></p>
            </div>
            <p>You must sign in using the invited email address and have a verified email before accepting.</p>
            <div style="margin:28px 0;text-align:center;">
              <a href="${safeUrl}" style="display:inline-block;padding:14px 28px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">
                View invitation
              </a>
            </div>
            <p style="font-size:13px;color:#6b7280;">This invitation expires on <strong>${escapeHtml(expiry)}</strong>.</p>
            <p style="font-size:13px;color:#6b7280;">If you were not expecting this invitation, you can ignore this email.</p>
            <hr style="border:0;border-top:1px solid #e5e7eb;margin:28px 0;" />
            <p style="font-size:13px;color:#6b7280;">Giggler Homes</p>
          </div>
        </body>
      </html>
    `,
  });
}
