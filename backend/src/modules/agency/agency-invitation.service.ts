import { createHash, randomBytes } from "node:crypto";

import { AppError } from "../../common/errors/AppError.js";
import { prisma } from "../../lib/prisma.js";
import { env } from "../../config/env.js";
import { sendAgencyInvitationEmail } from "../../services/email.service.js";

const INVITATION_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_PENDING_INVITATIONS = 50;

type CreateAgencyInvitationInput = {
  email: string;
  name?: string;
  role: "ADMIN" | "AGENT";
};

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function generateInvitationToken(): string {
  return randomBytes(32).toString("hex");
}

function hashInvitationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function getFullName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`.trim();
}

async function assertAgencyPermission(
  agencyId: string,
  userId: string,
  invitedRole?: "ADMIN" | "AGENT",
) {
  const membership = await prisma.agencyMember.findUnique({
    where: {
      agencyId_userId: { agencyId, userId },
    },
    select: {
      role: true,
      status: true,
      agency: {
        select: {
          id: true,
          deletedAt: true,
          status: true,
        },
      },
    },
  });

  if (!membership || membership.status !== "ACTIVE") {
    throw new AppError(
      "You do not have an active membership in this agency",
      403,
    );
  }

  if (membership.agency.deletedAt) {
    throw new AppError("Agency not found", 404);
  }

  if (
    membership.agency.status === "SUSPENDED" ||
    membership.agency.status === "CLOSED"
  ) {
    throw new AppError("This agency cannot manage invitations", 403);
  }

  if (invitedRole === "ADMIN" && membership.role !== "OWNER") {
    throw new AppError("Only the agency owner can invite administrators", 403);
  }

  if (
    invitedRole === "AGENT" &&
    !["OWNER", "ADMIN"].includes(membership.role)
  ) {
    throw new AppError("You cannot invite agency members", 403);
  }

  return membership;
}

/**
 * Create and send an agency invitation.
 */
export async function createAgencyInvitation(
  agencyId: string,
  invitedById: string,
  input: CreateAgencyInvitationInput,
) {
  const invitedEmail = normalizeEmail(input.email);
  const now = new Date();

  const rawToken = generateInvitationToken();
  const tokenHash = hashInvitationToken(rawToken);

  const invitation = await prisma.$transaction(async (tx) => {
    // Serialize invitation creation for the agency
    const lockedAgencies = await tx.$queryRaw<{ id: string }[]>`
            SELECT "id"
            FROM "Agency"
            WHERE "id" = ${agencyId}
            FOR UPDATE
        `;

    if (lockedAgencies.length === 0) {
      throw new AppError("Agency not found", 404);
    }

    const membership = await tx.agencyMember.findUnique({
      where: {
        agencyId_userId: { agencyId, userId: invitedById },
      },
      select: {
        role: true,
        status: true,
      },
    });

    if (!membership || membership.status !== "ACTIVE") {
      throw new AppError(
        "You do not have an active membership in this agency",
        403,
      );
    }

    const agency = await tx.agency.findUnique({
      where: { id: agencyId },
      select: {
        id: true,
        name: true,
        status: true,
        deletedAt: true,
      },
    });

    if (!agency || agency.deletedAt) {
      throw new AppError("Agency not found", 404);
    }

    if (agency.status === "SUSPENDED" || agency.status === "CLOSED") {
      throw new AppError("This agency cannot send invitations", 403);
    }

    if (input.role === "ADMIN" && membership.role !== "OWNER") {
      throw new AppError(
        "Only the agency owner can invite administrators",
        403,
      );
    }

    if (
      input.role === "AGENT" &&
      !["OWNER", "ADMIN"].includes(membership.role)
    ) {
      throw new AppError("You cannot invite agency members", 403);
    }

    const inviter = await tx.user.findUnique({
      where: { id: invitedById },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        status: true,
      },
    });

    if (!inviter || inviter.status !== "ACTIVE") {
      throw new AppError("Your account cannot send invitations", 403);
    }

    if (normalizeEmail(inviter.email) === invitedEmail) {
      throw new AppError("You cannot invite yourself", 400);
    }

    await tx.agencyInvitation.updateMany({
      where: {
        agencyId,
        status: "PENDING",
        expiresAt: { lte: now },
      },
      data: {
        status: "EXPIRED",
        respondedAt: now,
      },
    });

    const existingInvitation = await tx.agencyInvitation.findFirst({
      where: {
        agencyId,
        invitedEmail,
        status: "PENDING",
      },
      select: { id: true },
    });

    if (existingInvitation) {
      throw new AppError(
        "A pending invitation already exists for this email address",
        409,
      );
    }

    const existingUser = await tx.user.findUnique({
      where: { email: invitedEmail },
      select: { id: true },
    });

    if (existingUser) {
      const existingMembership = await tx.agencyMember.findUnique({
        where: {
          agencyId_userId: {
            agencyId,
            userId: existingUser.id,
          },
        },
        select: { status: true },
      });

      if (existingMembership) {
        throw new AppError(
          existingMembership.status === "REMOVED"
            ? "This user was previously a member. Restore their membership instead of inviting them again."
            : "This user already has a membership in this agency",
          409,
        );
      }
    }

    const pendingCount = await tx.agencyInvitation.count({
      where: {
        agencyId,
        status: "PENDING",
      },
    });

    if (pendingCount >= MAX_PENDING_INVITATIONS) {
      throw new AppError(
        "This agency has reached the maximum of 50 pending invitations",
        409,
      );
    }

    const createdInvitation = await tx.agencyInvitation.create({
      data: {
        agencyId,
        invitedById,
        invitedEmail,
        invitedName: input.name?.trim() || null,
        role: input.role,
        tokenHash,
        expiresAt: new Date(now.getTime() + INVITATION_EXPIRY_MS),
      },
      select: {
        id: true,
        invitedEmail: true,
        invitedName: true,
        role: true,
        status: true,
        expiresAt: true,
        createdAt: true,
      },
    });

    return {
      invitation: createdInvitation,
      agencyName: agency.name,
      inviterName: getFullName(inviter.firstName, inviter.lastName),
      inviterEmail: inviter.email,
    };
  });

  // Deliver email after the database transaction commits.
  const invitationUrl = new URL("/agency-invitations/accept", env.frontendUrl);

  invitationUrl.searchParams.set("token", rawToken);

  try {
    await sendAgencyInvitationEmail({
      to: invitation.invitation.invitedEmail,
      invitedName: invitation.invitation.invitedName,
      inviterName: invitation.inviterName,
      inviterEmail: invitation.inviterEmail,
      agencyName: invitation.agencyName,
      role: input.role,
      invitationUrl: invitationUrl.toString(),
      expiresAt: invitation.invitation.expiresAt,
    });
  } catch (error) {
    await prisma.agencyInvitation.updateMany({
      where: {
        id: invitation.invitation.id,
        tokenHash,
        status: "PENDING",
      },
      data: {
        status: "REVOKED",
        respondedAt: new Date(),
      },
    });

    throw error;
  }

  return invitation.invitation;
}

/**
 * Retrieve invitations for an agency.
 * OWNER and ADMIN members can view invitations.
 */
export async function getAgencyInvitations(
  agencyId: string,
  userId: string,
) {
  const membership = await assertAgencyPermission(agencyId, userId);

  if (!["OWNER", "ADMIN"].includes(membership.role)) {
    throw new AppError("You cannot view agency invitations", 403);
  }

  const now = new Date();

  await prisma.agencyInvitation.updateMany({
    where: {
      agencyId,
      status: "PENDING",
      expiresAt: { lte: now },
    },
    data: {
      status: "EXPIRED",
      respondedAt: now,
    },
  });

  return prisma.agencyInvitation.findMany({
    where: { agencyId },
    select: {
      id: true,
      invitedEmail: true,
      invitedName: true,
      role: true,
      status: true,
      expiresAt: true,
      respondedAt: true,
      createdAt: true,
      invitedBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

async function validateInvitationRecipient(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  invitedEmail: string,
  userId: string,
) {
  const user = await tx.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      status: true,
      isEmailVerified: true,
    },
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (user.status !== "ACTIVE") {
    throw new AppError("This account cannot respond to invitations", 403);
  }

  if (normalizeEmail(user.email) !== normalizeEmail(invitedEmail)) {
    throw new AppError(
      "This invitation was sent to a different email address",
      403,
    );
  }

  if (!user.isEmailVerified) {
    throw new AppError(
      "Verify your email address before responding to this invitation",
      403,
    );
  }

  return user;
}

/**
 * Accept an agency invitation.
 */
export async function acceptAgencyInvitation(
  rawToken: string,
  userId: string,
) {
  if (!/^[a-f0-9]{64}$/i.test(rawToken)) {
    throw new AppError("Invalid invitation token", 400);
  }

  const tokenHash = hashInvitationToken(rawToken);
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const lockedInvitations = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "AgencyInvitation"
      WHERE "tokenHash" = ${tokenHash}
      FOR UPDATE
    `;

    if (lockedInvitations.length === 0) {
      throw new AppError("Invitation not found", 404);
    }

    const invitation = await tx.agencyInvitation.findUnique({
      where: { tokenHash },
      include: {
        agency: {
          select: {
            id: true,
            name: true,
            status: true,
            deletedAt: true,
          },
        },
      },
    });

    if (!invitation) {
      throw new AppError("Invitation not found", 404);
    }

    if (invitation.status !== "PENDING") {
      throw new AppError("This invitation is no longer active", 409);
    }

    if (invitation.expiresAt <= now) {
      await tx.agencyInvitation.update({
        where: { id: invitation.id },
        data: {
          status: "EXPIRED",
          respondedAt: now,
        },
      });

      return { expired: true };
    }

    if (
      invitation.agency.deletedAt ||
      invitation.agency.status === "SUSPENDED" ||
      invitation.agency.status === "CLOSED"
    ) {
      throw new AppError("This agency cannot accept invitations", 403);
    }

    const user = await validateInvitationRecipient(
      tx,
      invitation.invitedEmail,
      userId,
    );

    const existingMembership = await tx.agencyMember.findUnique({
      where: {
        agencyId_userId: {
          agencyId: invitation.agencyId,
          userId,
        },
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (existingMembership && existingMembership.status !== "REMOVED") {
      throw new AppError("You already have a membership in this agency", 409);
    }

    const member = existingMembership
      ? await tx.agencyMember.update({
          where: { id: existingMembership.id },
          data: {
            role: invitation.role,
            status: "ACTIVE",
            joinedAt: now,
          },
        })
      : await tx.agencyMember.create({
          data: {
            agencyId: invitation.agencyId,
            userId,
            role: invitation.role,
            status: "ACTIVE",
          },
        });

    await tx.agencyInvitation.update({
      where: { id: invitation.id },
      data: {
        status: "ACCEPTED",
        acceptedById: user.id,
        respondedAt: now,
      },
    });

    return {
      expired: false,
      invitationId: invitation.id,
      agencyId: invitation.agencyId,
      agencyName: invitation.agency.name,
      membership: member,
    };
  }).then((result) => {
    if (result.expired) {
      throw new AppError("This invitation has expired", 400);
    }

    return result;
  });
}

/**
 * Decline an agency invitation.
 */
export async function declineAgencyInvitation(
  rawToken: string,
  userId: string,
) {
  if (!/^[a-f0-9]{64}$/i.test(rawToken)) {
    throw new AppError("Invalid invitation token", 400);
  }

  const tokenHash = hashInvitationToken(rawToken);
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const lockedInvitations = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "AgencyInvitation"
      WHERE "tokenHash" = ${tokenHash}
      FOR UPDATE
    `;

    if (lockedInvitations.length === 0) {
      throw new AppError("Invitation not found", 404);
    }

    const invitation = await tx.agencyInvitation.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        invitedEmail: true,
        status: true,
        expiresAt: true,
      },
    });

    if (!invitation) {
      throw new AppError("Invitation not found", 404);
    }

    if (invitation.status !== "PENDING") {
      throw new AppError("This invitation is no longer active", 409);
    }

    if (invitation.expiresAt <= now) {
      await tx.agencyInvitation.update({
        where: { id: invitation.id },
        data: {
          status: "EXPIRED",
          respondedAt: now,
        },
      });

      return { expired: true };
    }

    await validateInvitationRecipient(tx, invitation.invitedEmail, userId);

    const result = await tx.agencyInvitation.update({
      where: { id: invitation.id },
      data: {
        status: "DECLINED",
        acceptedById: userId,
        respondedAt: now,
      },
      select: {
        id: true,
        status: true,
        respondedAt: true,
      },
    });

    return { expired: false, invitation: result };
  }).then((result) => {
    if (result.expired) {
      throw new AppError("This invitation has expired", 400);
    }

    return result.invitation;
  });
}

/**
 * Revoke a pending invitation.
 * OWNER can revoke any invitation.
 * ADMIN can only revoke their own AGENT invitations.
 */
export async function revokeAgencyInvitation(
  agencyId: string,
  invitationId: string,
  userId: string,
) {
  return prisma.$transaction(async (tx) => {
    const invitation = await tx.agencyInvitation.findFirst({
      where: {
        id: invitationId,
        agencyId,
      },
      select: {
        id: true,
        invitedById: true,
        role: true,
        status: true,
      },
    });

    if (!invitation) {
      throw new AppError("Invitation not found", 404);
    }

    const membership = await tx.agencyMember.findUnique({
      where: {
        agencyId_userId: { agencyId, userId },
      },
      select: {
        role: true,
        status: true,
      },
    });

    if (!membership || membership.status !== "ACTIVE") {
      throw new AppError("You do not have an active membership in this agency", 403);
    }

    const isOwner = membership.role === "OWNER";
    const isAuthorizedAdmin =
      membership.role === "ADMIN" &&
      invitation.role === "AGENT" &&
      invitation.invitedById === userId;

    if (!isOwner && !isAuthorizedAdmin) {
      throw new AppError("You cannot revoke this invitation", 403);
    }

    if (invitation.status !== "PENDING") {
      throw new AppError("Only pending invitations can be revoked", 409);
    }

    return tx.agencyInvitation.update({
      where: { id: invitation.id },
      data: {
        status: "REVOKED",
        respondedAt: new Date(),
      },
      select: {
        id: true,
        status: true,
        respondedAt: true,
      },
    });
  });
}