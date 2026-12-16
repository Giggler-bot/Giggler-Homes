
import { z } from "zod";

// Create ownership invitation
export const createOwnershipInvitationSchema = z
  .object({
    params: z
      .object({
        propertyId: z.uuid("Invalid property ID"),
      })
      .strict(),

    body: z
      .object({
        email: z.email().trim().toLowerCase(),
        name: z.string().trim().min(2).max(150).optional(),
      })
      .strict(),

    query: z.object({}).strict(),
  })
  .strict();

// Get ownership invitations for a property

export const getPropertyOwnershipInvitationsSchema = z
  .object({
    params: z
      .object({
        propertyId: z.uuid("Invalid property ID"),
      })
      .strict(),

    body: z.object({}).strict(),
    query: z.object({}).strict(),
  })
  .strict();


// Accept ownership invitation
export const acceptOwnershipInvitationSchema = z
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

// Decline ownership invitation
export const declineOwnershipInvitationSchema = z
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

// Revoke ownership invitation
export const revokeOwnershipInvitationSchema = z
  .object({
    params: z
      .object({
        invitationId: z.uuid("Invalid invitation ID"),
      })
      .strict(),

    body: z.object({}).strict(),
    query: z.object({}).strict(),
  })
  .strict();
