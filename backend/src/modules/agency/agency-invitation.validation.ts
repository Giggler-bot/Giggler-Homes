import { z } from "zod";

// Create an agency invitation
export const createAgencyInvitationSchema = z.object({
  params: z
    .object({
      agencyId: z.uuid("Invalid agency ID"),
    })
    .strict(),
  body: z
    .object({
      email: z.email().trim().toLowerCase(),
      name: z.string().trim().min(2).max(150).optional(),
      role: z.enum(["ADMIN", "AGENT"]),
    })
    .strict(),
});

// Retrieve invitations belonging to an agency
export const getAgencyInvitationsSchema = z
  .object({
    params: z
      .object({
        agencyId: z.uuid("Invalid agency ID"),
      })
      .strict(),

    body: z.object({}).strict(),
    query: z.object({}).strict(),
  })
  .strict();

// Accept an agency invitation
export const acceptAgencyInvitationSchema = z
  .object({
    params: z.object({}).strict(),

    body: z
      .object({
        token: z
          .string()
          .regex(/^[a-fA-F0-9]{64}$/, "Invalid invitation token"),
      })
      .strict(),

    query: z.object({}).strict(),
  })
  .strict();

// Decline an agency invitation
export const declineAgencyInvitationSchema = z
  .object({
    params: z.object({}).strict(),

    body: z
      .object({
        token: z
          .string()
          .regex(/^[a-fA-F0-9]{64}$/, "Invalid invitation token"),
      })
      .strict(),

    query: z.object({}).strict(),
  })
  .strict();

// Revoke an agency invitation
export const revokeAgencyInvitationSchema = z
  .object({
    params: z
      .object({
        agencyId: z.uuid("Invalid agency ID"),
        invitationId: z.uuid("Invalid invitation ID"),
      })
      .strict(),

    body: z.object({}).strict(),
    query: z.object({}).strict(),
  })
  .strict();