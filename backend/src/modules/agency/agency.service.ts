import { AppError } from "../../common/errors/AppError.js";
import { generateSlug } from "../../common/utils/slug.js";
import { prisma } from "../../lib/prisma.js";

type CreateAgencyInput = {
  name: string;
  description?: string;
  phone?: string;
  email?: string;
  locationId?: string;
};

type UpdateAgencyInput = {
  name?: string;
  description?: string | null;
  phone?: string | null;
  email?: string | null;
  locationId?: string | null;
};

/**
 * Create an agency and assign the authenticated user as its initial OWNER.
 *
 * Email verification is checked here rather than relying only on routes.
 * Agency creation and initial membership creation are atomic.
 */
export async function createAgency(userId: string, input: CreateAgencyInput) {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        status: true,
        isEmailVerified: true,
      },
    });

    if (!user) {
      throw new AppError("User not found", 404);
    }

    if (user.status !== "ACTIVE") {
      throw new AppError("This account cannot create an agency", 403);
    }

    if (!user.isEmailVerified) {
      throw new AppError(
        "Verify your email address before creating an agency",
        403,
      );
    }

    if(input.locationId){
        const location = await tx.location.findUnique({
            where: { id: input.locationId},
            select: { id: true},
        });

        if(!location) {
            throw new AppError("Location not found", 404);
        }
    }

    const agency = await tx.agency.create({
        data: {
            name: input.name,
            slug: generateSlug(input.name),
            description: input.description,
            phone: input.phone,
            email: input.email,
            locationId: input.locationId,
        },
    });

    await tx.agencyMember.create({
        data: {
            agencyId: agency.id,
            userId,
            role: "OWNER",
            status: "ACTIVE",
        },
    });

    return tx.agency.findUniqueOrThrow({
        where: { id: agency.id},
        include: {
            location: true,
        },
    });
  });
}

/**
 * Retrieve all non-deleted agencies associated with the authenticated user.
 * Membership status is included so the client can distinguish active,
 * suspended and removed memberships.
 */
export async function getMyAgencies(userId: string) {
  return prisma.agencyMember.findMany({
    where: {
      userId,
      agency: {
        deletedAt: null,
      },
    },
    select: {
      id: true,
      role: true,
      status: true,
      jobTitle: true,
      isPublic: true,
      joinedAt: true,
      agency: {
        include: {
          location: true,
        },
      },
    },
    orderBy: {
      joinedAt: "desc",
    },
  });
}

/**
 * Ensure the user has an active membership in the requested agency.
 */
async function assertActiveAgencyMember(
  agencyId: string,
  userId: string,
) {
  const agency = await prisma.agency.findUnique({
    where: { id: agencyId },
    select: {
      id: true,
      deletedAt: true,
    },
  });

  if (!agency || agency.deletedAt) {
    throw new AppError("Agency not found", 404);
  }

  const membership = await prisma.agencyMember.findUnique({
    where: {
      agencyId_userId: {
        agencyId,
        userId,
      },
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

  return membership;
}

/**
 * Retrieve an agency profile.
 * Only active agency members can access this endpoint.
 */
export async function getAgency(
  agencyId: string,
  userId: string,
) {
  await assertActiveAgencyMember(agencyId, userId);

  return prisma.agency.findUniqueOrThrow({
    where: { id: agencyId },
    include: {
      location: true,
    },
  });
}

/**
 * Update an agency profile.
 * Only active OWNER and ADMIN members can update it.
 */
export async function updateAgency(
  agencyId: string,
  userId: string,
  input: UpdateAgencyInput,
) {
  const membership = await assertActiveAgencyMember(agencyId, userId);

  if (membership.role !== "OWNER" && membership.role !== "ADMIN") {
    throw new AppError(
      "Only agency owners and administrators can update the agency profile",
      403,
    );
  }

  if (input.locationId) {
    const location = await prisma.location.findUnique({
      where: { id: input.locationId },
      select: { id: true },
    });

    if (!location) {
      throw new AppError("Location not found", 404);
    }
  }

  return prisma.agency.update({
    where: { id: agencyId },
    data: input,
    include: {
      location: true,
    },
  });
}