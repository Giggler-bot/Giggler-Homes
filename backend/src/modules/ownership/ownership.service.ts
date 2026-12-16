
import { createHash, randomBytes } from "node:crypto";

import { Prisma } from "../../generated/prisma/client.js";
import { AppError } from "../../common/errors/AppError.js";
import { prisma } from "../../lib/prisma.js";
import { env } from "../../config/env.js";
import { sendOwnershipInvitationEmail } from "../../services/email.service.js";

const INVITATION_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_PENDING_INVITATIONS = 20;

type CreateOwnershipInvitationInput = {
  email: string;
  name?: string;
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

/**
 * Create an ownership invitation for an additional property owner.
 *
 * Only the property's primary owner can invite additional owners.
 * The primary Property.ownerId is never changed.
 */
export async function createOwnershipInvitation(
  propertyId: string,
  invitedById: string,
  input: CreateOwnershipInvitationInput,
) {
  const invitedEmail = normalizeEmail(input.email);
  const now = new Date();

  const rawToken = generateInvitationToken();
  const tokenHash = hashInvitationToken(rawToken);

  const invitation = await prisma.$transaction(async (tx) => {
    // Serialize invitation creation for this property.
    // This prevents concurrent requests from exceeding the pending limit.
    const lockedProperties = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "Property"
      WHERE "id" = ${propertyId}
      FOR UPDATE
    `;

    if (lockedProperties.length === 0) {
      throw new AppError("Property not found", 404);
    }

    const property = await tx.property.findUnique({
      where: { id: propertyId },
      select: {
        id: true,
        title: true,
        ownerId: true,
        deletedAt: true,
      },
    });

    if (!property) {
      throw new AppError("Property not found", 404);
    }

    if (property.deletedAt) {
      throw new AppError("This property has been deleted", 400);
    }

    if (property.ownerId !== invitedById) {
      throw new AppError(
        "Only the primary property owner can invite additional owners",
        403,
      );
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

    if (!inviter) {
      throw new AppError("User not found", 404);
    }

    if (inviter.status !== "ACTIVE") {
      throw new AppError("This account cannot send invitations", 403);
    }

    if (normalizeEmail(inviter.email) === invitedEmail) {
      throw new AppError("You cannot invite yourself", 400);
    }

    // Expire stale invitations before checking the pending limit.
    await tx.propertyOwnershipInvitation.updateMany({
      where: {
        propertyId,
        status: "PENDING",
        expiresAt: { lte: now },
      },
      data: {
        status: "EXPIRED",
        respondedAt: now,
      },
    });

    const existingInvitation =
      await tx.propertyOwnershipInvitation.findFirst({
        where: {
          propertyId,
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
      const existingOwnership = await tx.propertyOwnership.findFirst({
        where: {
          propertyId,
          propertyOwner: {
            userId: existingUser.id,
          },
        },
        select: { id: true },
      });

      if (existingOwnership) {
        throw new AppError(
          "This user is already associated with the property",
          409,
        );
      }
    }

    const pendingCount = await tx.propertyOwnershipInvitation.count({
      where: {
        propertyId,
        status: "PENDING",
      },
    });

    if (pendingCount >= MAX_PENDING_INVITATIONS) {
      throw new AppError(
        "This property has reached the maximum of 20 pending invitations",
        409,
      );
    }

    const createdInvitation =
      await tx.propertyOwnershipInvitation.create({
        data: {
          propertyId,
          invitedById,
          invitedEmail,
          invitedName: input.name?.trim() || null,
          tokenHash,
          expiresAt: new Date(now.getTime() + INVITATION_EXPIRY_MS),
        },
        select: {
          id: true,
          invitedEmail: true,
          invitedName: true,
          expiresAt: true,
          createdAt: true,
        },
      });

    return {
      invitation: createdInvitation,
      propertyTitle: property.title,
      inviterName: getFullName(inviter.firstName, inviter.lastName),
      inviterEmail: inviter.email,
    };
  });

  // Email delivery happens after the database transaction commits.
  const invitationUrl = new URL(
  "/ownership-invitations/accept",
  env.frontendUrl,
);

  invitationUrl.searchParams.set("token", rawToken);

  try {
    await sendOwnershipInvitationEmail({
      to: invitation.invitation.invitedEmail,
      invitedName: invitation.invitation.invitedName,
      inviterName: invitation.inviterName,
      inviterEmail: invitation.inviterEmail,
      propertyTitle: invitation.propertyTitle,
      invitationUrl: invitationUrl.toString(),
      expiresAt: invitation.invitation.expiresAt,
    });
  } catch (error) {
    // Revoke this invitation if email delivery fails.
    // The token hash ensures a different invitation cannot be affected.
    await prisma.propertyOwnershipInvitation.updateMany({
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
 * Retrieve ownership invitations for a property.
 * Only the primary owner can retrieve this list.
 */
export async function getPropertyOwnershipInvitations(
  propertyId: string,
  userId: string,
) {
  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    select: {
      id: true,
      ownerId: true,
      deletedAt: true,
    },
  });

  if (!property) {
    throw new AppError("Property not found", 404);
  }

  if (property.deletedAt) {
    throw new AppError("This property has been deleted", 404);
  }

  if (property.ownerId !== userId) {
    throw new AppError(
      "Only the primary property owner can view invitations",
      403,
    );
  }

  const now = new Date();

  await prisma.propertyOwnershipInvitation.updateMany({
    where: {
      propertyId,
      status: "PENDING",
      expiresAt: { lte: now },
    },
    data: {
      status: "EXPIRED",
      respondedAt: now,
    },
  });

  return prisma.propertyOwnershipInvitation.findMany({
    where: { propertyId },
    select: {
      id: true,
      invitedEmail: true,
      invitedName: true,
      status: true,
      expiresAt: true,
      respondedAt: true,
      createdAt: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}

/**
 * Validate an invitation against the authenticated user's account.
 */
async function validateInvitationRecipient(
  tx: Prisma.TransactionClient,
  invitedEmail: string,
  userId: string,
) {
  const user = await tx.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      firstName: true,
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
 * Accept an ownership invitation.
 *
 * Acceptance creates an additional ownership association.
 * It does not change Property.ownerId and is not legal verification.
 */
export async function acceptOwnershipInvitation(
  rawToken: string,
  userId: string,
) {
  if (!/^[a-f0-9]{64}$/i.test(rawToken)) {
    throw new AppError("Invalid invitation token", 400);
  }

  const tokenHash = hashInvitationToken(rawToken);
  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    const lockedInvitations = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "PropertyOwnershipInvitation"
      WHERE "tokenHash" = ${tokenHash}
      FOR UPDATE
    `;

    if (lockedInvitations.length === 0) {
      throw new AppError("Invitation not found", 404);
    }

    const invitation = await tx.propertyOwnershipInvitation.findUnique({
      where: { tokenHash },
      include: {
        property: {
          select: {
            id: true,
            title: true,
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
      await tx.propertyOwnershipInvitation.update({
        where: { id: invitation.id },
        data: {
          status: "EXPIRED",
          respondedAt: now,
        },
      });

      throw new AppError("This invitation has expired", 400);
    }

    if (invitation.property.deletedAt) {
      throw new AppError(
        "This property is no longer available",
        400,
      );
    }

    const user = await validateInvitationRecipient(
      tx,
      invitation.invitedEmail,
      userId,
    );

    const existingPropertyOwner = await tx.propertyOwner.findUnique({
      where: { userId },
      select: { id: true },
    });

    const propertyOwner = existingPropertyOwner
      ? await tx.propertyOwner.update({
          where: { userId },
          data: {
            name: invitation.invitedName || user.firstName,
            email: user.email,
          },
          select: { id: true },
        })
      : await tx.propertyOwner.create({
          data: {
            userId,
            name: invitation.invitedName || user.firstName,
            email: user.email,
          },
          select: { id: true },
        });

    const existingAssociation = await tx.propertyOwnership.findUnique({
      where: {
        propertyId_propertyOwnerId: {
          propertyId: invitation.propertyId,
          propertyOwnerId: propertyOwner.id,
        },
      },
      select: { id: true },
    });

    if (!existingAssociation) {
      await tx.propertyOwnership.create({
        data: {
          propertyId: invitation.propertyId,
          propertyOwnerId: propertyOwner.id,
        },
      });
    }

    await tx.propertyOwnershipInvitation.update({
      where: { id: invitation.id },
      data: {
        status: "ACCEPTED",
        acceptedById: userId,
        respondedAt: now,
      },
    });

    return {
      invitationId: invitation.id,
      propertyId: invitation.propertyId,
      propertyTitle: invitation.property.title,
      propertyOwnerId: propertyOwner.id,
    };
  });

  return result;
}

/**
 * Decline an ownership invitation.
 * The authenticated user's verified email must match the invitation.
 */
export async function declineOwnershipInvitation(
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
      FROM "PropertyOwnershipInvitation"
      WHERE "tokenHash" = ${tokenHash}
      FOR UPDATE
    `;

    if (lockedInvitations.length === 0) {
      throw new AppError("Invitation not found", 404);
    }

    const invitation = await tx.propertyOwnershipInvitation.findUnique({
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
      await tx.propertyOwnershipInvitation.update({
        where: { id: invitation.id },
        data: {
          status: "EXPIRED",
          respondedAt: now,
        },
      });

      throw new AppError("This invitation has expired", 400);
    }

    await validateInvitationRecipient(
      tx,
      invitation.invitedEmail,
      userId,
    );

    return tx.propertyOwnershipInvitation.update({
      where: { id: invitation.id },
      data: {
        status: "DECLINED",
        respondedAt: now,
      },
      select: {
        id: true,
        status: true,
        respondedAt: true,
      },
    });
  });
}

/**
 * Revoke a pending invitation.
 * Only the property's primary owner can revoke it.
 */
export async function revokeOwnershipInvitation(
  invitationId: string,
  userId: string,
) {
  return prisma.$transaction(async (tx) => {
    const invitation = await tx.propertyOwnershipInvitation.findUnique({
      where: { id: invitationId },
      select: {
        id: true,
        propertyId: true,
        status: true,
      },
    });

    if (!invitation) {
      throw new AppError("Invitation not found", 404);
    }

    const property = await tx.property.findUnique({
      where: { id: invitation.propertyId },
      select: { ownerId: true },
    });

    if (!property) {
      throw new AppError("Property not found", 404);
    }

    if (property.ownerId !== userId) {
      throw new AppError(
        "Only the primary property owner can revoke invitations",
        403,
      );
    }

    if (invitation.status !== "PENDING") {
      throw new AppError("Only pending invitations can be revoked", 409);
    }

    return tx.propertyOwnershipInvitation.update({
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
