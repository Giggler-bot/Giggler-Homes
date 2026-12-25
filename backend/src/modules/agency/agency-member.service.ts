import { AppError } from "../../common/errors/AppError.js";
import { prisma } from "../../lib/prisma.js";

/**
 * Retrieve active and suspended members of an agency.
 * Only users with an active membership can access the member list.
 * Removed memberships remain in the database but are excluded here.
 */
export async function getAgencyMembers(agencyId: string, userId: string) {
  const agency = await prisma.agency.findFirst({
    where: {
      id: agencyId,
      deletedAt: null,
    },
    select: {
      id: true,
    },
  });

  if (!agency) {
    throw new AppError("Agency not found", 404);
  }

  const viewerMembership = await prisma.agencyMember.findUnique({
    where: {
      agencyId_userId: {
        agencyId,
        userId,
      },
    },
    select: {
      status: true,
    },
  });

  if (!viewerMembership || viewerMembership.status !== "ACTIVE") {
    throw new AppError(
      "You do not have an active membership in this agency",
      403,
    );
  }

  return prisma.agencyMember.findMany({
    where: {
      agencyId,
      status: {
        in: ["ACTIVE", "SUSPENDED"],
      },
    },
    select: {
      id: true,
      agencyId: true,
      userId: true,
      role: true,
      status: true,
      jobTitle: true,
      joinedAt: true,
      updatedAt: true,
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          status: true,
        },
      },
    },
    orderBy: [{ role: "asc" }, { joinedAt: "asc" }],
  });
}

type UpdateAgencyMemberRoleInput = {
  role: "ADMIN" | "AGENT";
};

export async function updateAgencyMemberRole(
  agencyId: string,
  userId: string,
  memberId: string,
  input: UpdateAgencyMemberRoleInput,
) {
  return prisma.$transaction(async (tx) => {
    const agency = await tx.agency.findFirst({
      where: { id: agencyId, deletedAt: null },
      select: { id: true },
    });

    if (!agency) {
      throw new AppError("Agency not found", 404);
    }

    // Only an active OWNER can change member roles.
    const requester = await tx.agencyMember.findUnique({
      where: {
        agencyId_userId: { agencyId, userId },
      },
      select: { role: true, status: true },
    });

    if (!requester || requester.status !== "ACTIVE") {
      throw new AppError(
        "You do not have an active membership in this agency",
        403,
      );
    }

    if (requester.role !== "OWNER") {
      throw new AppError("Only the agency owner can change member roles", 403);
    }

    const targetMember = await tx.agencyMember.findFirst({
      where: { id: memberId, agencyId },
      select: {
        id: true,
        userId: true,
        role: true,
        status: true,
      },
    });

    if (!targetMember) {
      throw new AppError("Agency member not found", 404);
    }

    if (targetMember.userId === userId) {
      throw new AppError("You cannot change your own role", 403);
    }

    if (targetMember.role === "OWNER") {
      throw new AppError(
        "Agency ownership cannot be changed through this endpoint",
        403,
      );
    }

    if (targetMember.status !== "ACTIVE") {
      throw new AppError(
        "Only active members can have their roles changed",
        409,
      );
    }

    if (targetMember.role === input.role) {
      throw new AppError("The member already has this role", 409);
    }

    return tx.agencyMember.update({
      where: { id: memberId },
      data: { role: input.role },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });
  });
}

type UpdateAgencyMemberStatusInput = {
  status: "ACTIVE" | "SUSPENDED";
};

export async function updateAgencyMemberStatus(
  agencyId: string,
  userId: string,
  memberId: string,
  input: UpdateAgencyMemberStatusInput,
) {
  return prisma.$transaction(async (tx) => {
    const agency = await tx.agency.findFirst({
      where: { id: agencyId, deletedAt: null },
      select: { id: true },
    });

    if (!agency) {
      throw new AppError("Agency not found", 404);
    }

    const requester = await tx.agencyMember.findUnique({
      where: {
        agencyId_userId: { agencyId, userId },
      },
      select: { role: true, status: true },
    });

    if (!requester || requester.status !== "ACTIVE") {
      throw new AppError(
        "You do not have an active membership in this agency",
        403,
      );
    }

    if (requester.role !== "OWNER" && requester.role !== "ADMIN") {
      throw new AppError(
        "You do not have permission to manage agency members",
        403,
      );
    }

    const targetMember = await tx.agencyMember.findFirst({
      where: { id: memberId, agencyId },
      select: {
        id: true,
        userId: true,
        role: true,
        status: true,
      },
    });

    if (!targetMember) {
      throw new AppError("Agency member not found", 404);
    }

    if (targetMember.userId === userId) {
      throw new AppError("You cannot change your own membership status", 403);
    }

    if (targetMember.role === "OWNER") {
      throw new AppError(
        "The agency owner's membership status cannot be changed here",
        403,
      );
    }

    // ADMINs can manage AGENTs only.
    if (requester.role === "ADMIN" && targetMember.role !== "AGENT") {
      throw new AppError("Administrators can only manage agents", 403);
    }

    if (targetMember.status === "REMOVED") {
      throw new AppError(
        "Removed members cannot be reactivated through this endpoint",
        409,
      );
    }

    if (targetMember.status === input.status) {
      throw new AppError(
        `Member is already ${input.status.toLowerCase()}`,
        409,
      );
    }

    if (input.status === "SUSPENDED") {
      await tx.propertyRepresentation.updateMany({
        where: {
          agencyId,
          assignedMemberId: targetMember.id,
          status: { in: ["PENDING", "ACTIVE"] },
        },
        data: {
          assignedMemberId: null,
        },
      });
    }

    return tx.agencyMember.update({
      where: { id: memberId },
      data: { status: input.status },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });
  });
}

export async function removeAgencyMember(
  agencyId: string,
  userId: string,
  memberId: string,
) {
  return prisma.$transaction(async (tx) => {
    const agency = await tx.agency.findFirst({
      where: { id: agencyId, deletedAt: null },
      select: { id: true },
    });

    if (!agency) {
      throw new AppError("Agency not found", 404);
    }

    const requester = await tx.agencyMember.findUnique({
      where: { agencyId_userId: { agencyId, userId } },
      select: { role: true, status: true },
    });

    if (!requester || requester.status !== "ACTIVE") {
      throw new AppError(
        "You do not have an active membership in this agency",
        403,
      );
    }

    if (requester.role !== "OWNER" && requester.role !== "ADMIN") {
      throw new AppError(
        "You do not have permission to remove agency members",
        403,
      );
    }

    const target = await tx.agencyMember.findFirst({
      where: { id: memberId, agencyId },
      select: { id: true, userId: true, role: true, status: true },
    });

    if (!target) {
      throw new AppError("Agency member not found", 404);
    }

    if (target.userId === userId) {
      throw new AppError(
        "You cannot remove yourself through this endpoint",
        403,
      );
    }

    if (target.role === "OWNER") {
      throw new AppError("The agency owner cannot be removed", 403);
    }

    if (requester.role === "ADMIN" && target.role !== "AGENT") {
      throw new AppError("Administrators can only remove agents", 403);
    }

    if (target.status === "REMOVED") {
      throw new AppError("This member has already been removed", 409);
    }

    await tx.propertyRepresentation.updateMany({
      where: {
        agencyId,
        assignedMemberId: target.id,
        status: { in: ["PENDING", "ACTIVE"] },
      },
      data: {
        assignedMemberId: null,
      },
    });

    return tx.agencyMember.update({
      where: { id: memberId },
      data: { status: "REMOVED" },
      select: {
        id: true,
        agencyId: true,
        userId: true,
        role: true,
        status: true,
        updatedAt: true,
      },
    });
  });
}

export async function leaveAgency(agencyId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const agency = await tx.agency.findFirst({
      where: { id: agencyId, deletedAt: null },
      select: { id: true },
    });

    if (!agency) {
      throw new AppError("Agency not found", 404);
    }

    const membership = await tx.agencyMember.findUnique({
      where: {
        agencyId_userId: { agencyId, userId },
      },
      select: {
        id: true,
        role: true,
        status: true,
      },
    });

    if (!membership) {
      throw new AppError("Agency membership not found", 404);
    }

    if (membership.status !== "ACTIVE") {
      throw new AppError("Only active members can leave an agency", 403);
    }

    if (membership.role === "OWNER") {
      throw new AppError(
        "Transfer agency ownership or close the agency before leaving",
        409,
      );
    }

    await tx.propertyRepresentation.updateMany({
      where: {
        agencyId,
        assignedMemberId: membership.id,
        status: { in: ["PENDING", "ACTIVE"] },
      },
      data: {
        assignedMemberId: null,
      },
    });

    return tx.agencyMember.update({
      where: { id: membership.id },
      data: { status: "REMOVED" },
      select: {
        id: true,
        agencyId: true,
        userId: true,
        role: true,
        status: true,
        updatedAt: true,
      },
    });
  });
}

type TransferAgencyOwnershipInput = {
  newOwnerId: string;
};

export async function transferAgencyOwnership(
  agencyId: string,
  userId: string,
  input: TransferAgencyOwnershipInput,
) {
  return prisma.$transaction(async (tx) => {
    const agency = await tx.agency.findFirst({
      where: { id: agencyId, deletedAt: null },
      select: { id: true },
    });

    if (!agency) {
      throw new AppError("Agency not found", 404);
    }

    const currentOwner = await tx.agencyMember.findUnique({
      where: {
        agencyId_userId: { agencyId, userId },
      },
      select: {
        id: true,
        role: true,
        status: true,
      },
    });

    if (
      !currentOwner ||
      currentOwner.status !== "ACTIVE" ||
      currentOwner.role !== "OWNER"
    ) {
      throw new AppError(
        "Only the active agency owner can transfer ownership",
        403,
      );
    }

    if (input.newOwnerId === userId) {
      throw new AppError("You are already the agency owner", 400);
    }

    const newOwner = await tx.agencyMember.findUnique({
      where: {
        agencyId_userId: {
          agencyId,
          userId: input.newOwnerId,
        },
      },
      select: {
        id: true,
        role: true,
        status: true,
      },
    });

    if (!newOwner) {
      throw new AppError(
        "The proposed owner is not a member of this agency",
        404,
      );
    }

    if (newOwner.status !== "ACTIVE") {
      throw new AppError(
        "Ownership can only be transferred to an active member",
        409,
      );
    }

    if (newOwner.role !== "ADMIN" && newOwner.role !== "AGENT") {
      throw new AppError(
        "The proposed owner must be an administrator or agent",
        409,
      );
    }

    // Demote the current owner to ADMIN.
    const previousOwnerUpdate = await tx.agencyMember.updateMany({
      where: {
        id: currentOwner.id,
        agencyId,
        role: "OWNER",
        status: "ACTIVE",
      },
      data: { role: "ADMIN" },
    });

    if (previousOwnerUpdate.count !== 1) {
      throw new AppError(
        "Ownership transfer could not be completed. Please try again",
        409,
      );
    }

    // Promote the selected member to OWNER.
    const newOwnerUpdate = await tx.agencyMember.updateMany({
      where: {
        id: newOwner.id,
        agencyId,
        role: { in: ["ADMIN", "AGENT"] },
        status: "ACTIVE",
      },
      data: { role: "OWNER" },
    });

    if (newOwnerUpdate.count !== 1) {
      throw new AppError(
        "Ownership transfer could not be completed. Please try again",
        409,
      );
    }

    const [previousOwner, updatedOwner] = await Promise.all([
      tx.agencyMember.findUniqueOrThrow({
        where: { id: currentOwner.id },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      }),
      tx.agencyMember.findUniqueOrThrow({
        where: { id: newOwner.id },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      }),
    ]);

    return {
      previousOwner,
      newOwner: updatedOwner,
    };
  });
}
