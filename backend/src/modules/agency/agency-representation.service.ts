import { AppError } from "../../common/errors/AppError.js";
import { prisma } from "../../lib/prisma.js";

const REPRESENTATION_EXPIRY_DAYS = 7;

type CreateRepresentationRequestInput = {
  propertyId: string;
};

export async function createRepresentationRequest(
  agencyId: string,
  userId: string,
  input: CreateRepresentationRequestInput,
) {
  return prisma.$transaction(async (tx) => {
    const now = new Date();

    // Serialize requests for the same property.
    const lockProperty = await tx.$queryRaw<{ id: string }[]>`
       SELECT id
      FROM "Property"
      WHERE id = ${input.propertyId}
        AND "deletedAt" IS NULL
      FOR UPDATE`;

    if (lockProperty.length === 0) {
      throw new AppError("property not found", 404);
    }

    const agency = await tx.agency.findFirst({
      where: {
        id: agencyId,
        deletedAt: null,
        status: { notIn: ["SUSPENDED", "CLOSED"] },
      },
      select: { id: true },
    });

    if (!agency) {
      throw new AppError("Agency not found or unavailable", 404);
    }

    const requester = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true },
    });

    if (!requester || requester.status !== "ACTIVE") {
      throw new AppError("Your account cannot request representation", 403);
    }

    const membership = await tx.agencyMember.findUnique({
      where: {
        agencyId_userId: { agencyId, userId },
      },
      select: { role: true, status: true },
    });

    if (
      !membership ||
      membership.status !== "ACTIVE" ||
      !["OWNER", "ADMIN"].includes(membership.role)
    ) {
      throw new AppError(
        "Only active agency owners and administrators can request representation",
        403,
      );
    }

    // Expire old pending requests before checking duplicates.
    await tx.propertyRepresentation.updateMany({
      where: {
        propertyId: input.propertyId,
        status: "PENDING",
        expiresAt: { lte: now },
      },
      data: { status: "EXPIRED" },
    });

    const activeRepresentation = await tx.propertyRepresentation.findFirst({
      where: {
        propertyId: input.propertyId,
        status: "ACTIVE",
      },
      select: { id: true },
    });

    if (activeRepresentation) {
      throw new AppError(
        "This property already has an active agency representation",
        409,
      );
    }

    const existingRequest = await tx.propertyRepresentation.findFirst({
      where: {
        propertyId: input.propertyId,
        agencyId,
        status: "PENDING",
      },
      select: { id: true },
    });

    if (existingRequest) {
      throw new AppError(
        "Your agency already has a pending request for this property",
        409,
      );
    }

    const expiresAt = new Date(
      now.getTime() + REPRESENTATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
    );


    return tx.propertyRepresentation.create({
      data: {
        propertyId: input.propertyId,
        agencyId,
        requestedById: userId,
        status: "PENDING",
        expiresAt,
      },
      include: {
        agency: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        property: {
          select: {
            id: true,
            title: true,
            ownerId: true,
          },
        },
      },
    });
  });
}


type RepresentationDecision = "APPROVE" | "DECLINE";

export async function decideRepresentationRequest(
  representationId: string,
  userId: string,
  decision: RepresentationDecision,
) {
  const result = await prisma.$transaction(async (tx) => {
    const initialRequest = await tx.propertyRepresentation.findUnique({
      where: { id: representationId },
      select: { propertyId: true },
    });

    if (!initialRequest) {
      throw new AppError("Representation request not found", 404);
    }

    // Serialize decisions for this property.
    const lockedProperty = await tx.$queryRaw<{ id: string }[]>`
      SELECT id
      FROM "Property"
      WHERE id = ${initialRequest.propertyId}
        AND "deletedAt" IS NULL
      FOR UPDATE
    `;

    if (lockedProperty.length === 0) {
      throw new AppError("Property not found or unavailable", 404);
    }

    const request = await tx.propertyRepresentation.findUnique({
      where: { id: representationId },
      include: {
        property: {
          select: {
            id: true,
            title: true,
            ownerId: true,
          },
        },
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

    if (!request) {
      throw new AppError("Representation request not found", 404);
    }

    // Only the primary property manager can decide.
    if (request.property.ownerId !== userId) {
      throw new AppError(
        "Only the property's primary owner can decide this request",
        403,
      );
    }

    if (request.status !== "PENDING") {
      throw new AppError(
        "This representation request is no longer pending",
        409,
      );
    }

    const now = new Date();

    if (request.expiresAt && request.expiresAt <= now) {
      await tx.propertyRepresentation.update({
        where: { id: representationId },
        data: { status: "EXPIRED" },
      });

      return { expired: true as const };
    }

    if (
      request.agency.deletedAt ||
      ["SUSPENDED", "CLOSED"].includes(request.agency.status)
    ) {
      throw new AppError(
        "This agency is no longer eligible for representation",
        409,
      );
    }

    if (decision === "APPROVE") {
      const existingActiveRepresentation =
        await tx.propertyRepresentation.findFirst({
          where: {
            propertyId: request.propertyId,
            status: "ACTIVE",
          },
          select: { id: true },
        });

      if (existingActiveRepresentation) {
        throw new AppError(
          "This property already has an active agency representation",
          409,
        );
      }
    }

    return {
      expired: false as const,
      representation: await tx.propertyRepresentation.update({
        where: { id: representationId },
        data: {
          status: decision === "APPROVE" ? "ACTIVE" : "DECLINED",
          confirmedById: userId,
          ...(decision === "APPROVE"
            ? {
                startsAt: now,
                expiresAt: null,
              }
            : {}),
        },
        include: {
          agency: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          property: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      }),
    };
  });

  if (result.expired) {
    throw new AppError(
      "This representation request has expired",
      409,
    );
  }

  return result.representation;
}


export async function getAgencyRepresentations(
  agencyId: string,
  userId: string,
) {
  const membership = await prisma.agencyMember.findUnique({
    where: {
      agencyId_userId: { agencyId, userId },
    },
    select: { status: true },
  });

  if (!membership || membership.status !== "ACTIVE") {
    throw new AppError("You are not an active member of this agency", 403);
  }

  const agency = await prisma.agency.findFirst({
    where: { id: agencyId, deletedAt: null },
    select: { id: true },
  });

  if (!agency) {
    throw new AppError("Agency not found", 404);
  }

  return prisma.propertyRepresentation.findMany({
    where: { agencyId },
    include: {
      property: {
        select: {
          id: true,
          title: true,
          ownerId: true,
        },
      },
      assignedMember: {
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
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getPropertyRepresentationRequests(
  propertyId: string,
  userId: string,
) {
  const property = await prisma.property.findFirst({
    where: {
      id: propertyId,
      deletedAt: null,
    },
    select: {
      id: true,
      ownerId: true,
    },
  });

  if (!property) {
    throw new AppError("Property not found", 404);
  }

  if (property.ownerId !== userId) {
    throw new AppError(
      "Only the property's primary owner can view its incoming representation requests",
      403,
    );
  }

  const now = new Date();

  await prisma.propertyRepresentation.updateMany({
    where: {
      propertyId,
      status: "PENDING",
      expiresAt: { lte: now },
    },
    data: { status: "EXPIRED" },
  });

  return prisma.propertyRepresentation.findMany({
    where: {
      propertyId,
      status: "PENDING",
    },
    include: {
      agency: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      requestedBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getRepresentationDetails(
  representationId: string,
  userId: string,
) {
  const representation = await prisma.propertyRepresentation.findUnique({
    where: { id: representationId },
    include: {
      property: {
        select: {
          id: true,
          title: true,
          ownerId: true,
        },
      },
      agency: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      assignedMember: {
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
      },
      requestedBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      confirmedBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  if (!representation) {
    throw new AppError("Representation not found", 404);
  }

  const isPropertyOwner = representation.property.ownerId === userId;

  const membership = await prisma.agencyMember.findUnique({
    where: {
      agencyId_userId: {
        agencyId: representation.agencyId,
        userId,
      },
    },
    select: { status: true },
  });

  const isActiveAgencyMember = membership?.status === "ACTIVE";

  if (!isPropertyOwner && !isActiveAgencyMember) {
    throw new AppError(
      "You are not authorized to view this representation",
      403,
    );
  }

  return representation;
}


type AssignRepresentationInput = {
  memberId: string | null;
};

export async function assignRepresentation(
  representationId: string,
  userId: string,
  input: AssignRepresentationInput,
) {
  return prisma.$transaction(async (tx) => {
    const representation = await tx.propertyRepresentation.findUnique({
      where: { id: representationId },
      select: {
        id: true,
        agencyId: true,
        status: true,
      },
    });

    if (!representation) {
      throw new AppError("Representation not found", 404);
    }

    const manager = await tx.agencyMember.findUnique({
      where: {
        agencyId_userId: {
          agencyId: representation.agencyId,
          userId,
        },
      },
      select: {
        role: true,
        status: true,
      },
    });

    if (
      !manager ||
      manager.status !== "ACTIVE" ||
      !["OWNER", "ADMIN"].includes(manager.role)
    ) {
      throw new AppError(
        "Only active agency owners and administrators can assign representations",
        403,
      );
    }

    if (representation.status !== "ACTIVE") {
      throw new AppError(
        "Only active representations can be assigned",
        409,
      );
    }

    if (input.memberId === null) {
      return tx.propertyRepresentation.update({
        where: { id: representationId },
        data: { assignedMemberId: null },
      });
    }

    const member = await tx.agencyMember.findUnique({
      where: {
        id: input.memberId,
      },
      select: {
        id: true,
        agencyId: true,
        status: true,
        role: true,
        user: {
          select: { status: true },
        },
      },
    });

    if (
      !member ||
      member.agencyId !== representation.agencyId ||
      member.status !== "ACTIVE" ||
      member.user.status !== "ACTIVE"
    ) {
      throw new AppError(
        "The selected member is not an active member of this agency",
        400,
      );
    }

    return tx.propertyRepresentation.update({
      where: { id: representationId },
      data: { assignedMemberId: member.id },
      include: {
        assignedMember: {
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
        },
      },
    });
  });
}


export async function revokeRepresentation(
  representationId: string,
  userId: string,
) {
  const result = await prisma.$transaction(async (tx) => {
    const initial = await tx.propertyRepresentation.findUnique({
      where: { id: representationId },
      select: { propertyId: true },
    });

    if (!initial) {
      throw new AppError("Representation not found", 404);
    }

    const lockedProperty = await tx.$queryRaw<{ id: string }[]>`
      SELECT id
      FROM "Property"
      WHERE id = ${initial.propertyId}
      FOR UPDATE
    `;

    if (lockedProperty.length === 0) {
      throw new AppError("Property not found", 404);
    }

    const representation = await tx.propertyRepresentation.findUnique({
      where: { id: representationId },
      select: {
        id: true,
        agencyId: true,
        status: true,
        expiresAt: true,
      },
    });

    if (!representation) {
      throw new AppError("Representation not found", 404);
    }

    const member = await tx.agencyMember.findUnique({
      where: {
        agencyId_userId: {
          agencyId: representation.agencyId,
          userId,
        },
      },
      select: { role: true, status: true },
    });

    if (
      !member ||
      member.status !== "ACTIVE" ||
      !["OWNER", "ADMIN"].includes(member.role)
    ) {
      throw new AppError(
        "Only active agency owners and administrators can revoke representation",
        403,
      );
    }

    if (!["PENDING", "ACTIVE"].includes(representation.status)) {
      throw new AppError(
        "Only pending or active representations can be revoked",
        409,
      );
    }

    const now = new Date();

    if (
      representation.status === "PENDING" &&
      representation.expiresAt &&
      representation.expiresAt <= now
    ) {
      await tx.propertyRepresentation.update({
        where: { id: representationId },
        data: { status: "EXPIRED" },
      });

      return { expired: true as const };
    }

    const updated = await tx.propertyRepresentation.update({
      where: { id: representationId },
      data: {
        status: "REVOKED",
        ...(representation.status === "ACTIVE" ? { endsAt: now } : {}),
      },
    });

    return { expired: false as const, representation: updated };
  });

  if (result.expired) {
    throw new AppError("This representation request has expired", 409);
  }

  return result.representation;
}


export async function expireRepresentations() {
  const now = new Date();

  const [expiredRequests, expiredMandates] = await prisma.$transaction([
    prisma.propertyRepresentation.updateMany({
      where: {
        status: "PENDING",
        expiresAt: { lte: now },
      },
      data: { status: "EXPIRED" },
    }),

    prisma.propertyRepresentation.updateMany({
      where: {
        status: "ACTIVE",
        endsAt: { lte: now },
      },
      data: { status: "EXPIRED" },
    }),
  ]);

  return {
    expiredRequests: expiredRequests.count,
    expiredMandates: expiredMandates.count,
  };
}

