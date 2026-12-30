
import { AppError } from "../../common/errors/AppError.js";
import { prisma } from "../../lib/prisma.js";

type SubmitAgencyFirmLicenceInput = {
  licenceNumber: string;
  issuedAt?: Date;
  expiresAt?: Date;
};

/**
 * Submit a FIRM professional licence for an agency.
 *
 * Only the active agency OWNER can submit.
 * Each agency may have only one pending FIRM submission at a time.
 */
export async function submitAgencyFirmLicence(
  agencyId: string,
  userId: string,
  input: SubmitAgencyFirmLicenceInput,
) {
  try {
    return await prisma.$transaction(async (tx) => {
      // Lock the agency row to prevent concurrent submissions.
      const lockedAgency = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id"
        FROM "Agency"
        WHERE "id" = ${agencyId}
        FOR UPDATE
      `;

      if (lockedAgency.length === 0) {
        throw new AppError("Agency not found", 404);
      }

      const agency = await tx.agency.findUnique({
        where: { id: agencyId },
        select: {
          id: true,
          status: true,
          deletedAt: true,
        },
      });

      if (!agency || agency.deletedAt) {
        throw new AppError("Agency not found", 404);
      }

      if (agency.status === "SUSPENDED" || agency.status === "CLOSED") {
        throw new AppError(
          "This agency cannot submit a professional licence",
          403,
        );
      }

      const user = await tx.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          status: true,
          isEmailVerified: true,
        },
      });

      if (!user || user.status !== "ACTIVE") {
        throw new AppError("Your account cannot submit a licence", 403);
      }

      if (!user.isEmailVerified) {
        throw new AppError(
          "Verify your email address before submitting a licence",
          403,
        );
      }

      const membership = await tx.agencyMember.findUnique({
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

      if (membership.role !== "OWNER") {
        throw new AppError(
          "Only the agency owner can submit a firm licence",
          403,
        );
      }

      const pendingLicence = await tx.professionalLicence.findFirst({
        where: {
          agencyId,
          kind: "FIRM",
          status: "PENDING_VERIFICATION",
        },
        select: {
          id: true,
        },
      });

      if (pendingLicence) {
        throw new AppError(
          "This agency already has a pending firm licence submission",
          409,
        );
      }

      const licenceNumber = input.licenceNumber.trim();

      if (!licenceNumber) {
        throw new AppError("Licence number is required", 400);
      }

      if (
        input.issuedAt &&
        input.expiresAt &&
        input.expiresAt <= input.issuedAt
      ) {
        throw new AppError(
          "Licence expiry date must be later than its issue date",
          400,
        );
      }

      return tx.professionalLicence.create({
        data: {
          kind: "FIRM",
          issuer: "REAC",
          licenceNumber,
          issuedAt: input.issuedAt,
          expiresAt: input.expiresAt,
          agencyId,
          status: "PENDING_VERIFICATION",
        },
        select: {
          id: true,
          kind: true,
          issuer: true,
          licenceNumber: true,
          status: true,
          issuedAt: true,
          expiresAt: true,
          agencyId: true,
          createdAt: true,
        },
      });
    });
  } catch (error) {
    // The database unique constraint also prevents duplicate
    // issuer/licence-number combinations across all holders.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      throw new AppError(
        "This licence number has already been registered",
        409,
      );
    }

    throw error;
  }
}

/**
 * Retrieve all FIRM licence submissions belonging to an agency.
 * Only the active agency OWNER can access them.
 */
export async function getAgencyFirmLicences(
  agencyId: string,
  userId: string,
) {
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

  if (membership.role !== "OWNER") {
    throw new AppError(
      "Only the agency owner can view its firm licence records",
      403,
    );
  }

  return prisma.professionalLicence.findMany({
    where: {
      agencyId,
      kind: "FIRM",
    },
    select: {
      id: true,
      kind: true,
      issuer: true,
      licenceNumber: true,
      status: true,
      issuedAt: true,
      expiresAt: true,
      reviewedAt: true,
      rejectionReason: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}


type SubmitIndividualProfessionalLicenceInput = {
  kind: "AGENT" | "BROKER";
  licenceNumber: string;
  issuedAt?: Date;
  expiresAt?: Date;
};

/**
 * Submit an individual AGENT or BROKER professional licence.
 *
 * Agency membership is not required.
 * Each user may have one pending submission per licence kind.
 */
export async function submitIndividualProfessionalLicence(
  userId: string,
  input: SubmitIndividualProfessionalLicenceInput,
) {
  try {
    return await prisma.$transaction(async (tx) => {
      // Lock the user row to prevent concurrent submissions.
      const lockedUser = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id"
        FROM "User"
        WHERE "id" = ${userId}
        FOR UPDATE
      `;

      if (lockedUser.length === 0) {
        throw new AppError("User account not found", 404);
      }

      const user = await tx.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          status: true,
          isEmailVerified: true,
        },
      });

      if (!user || user.status !== "ACTIVE") {
        throw new AppError(
          "Your account cannot submit a professional licence",
          403,
        );
      }

      if (!user.isEmailVerified) {
        throw new AppError(
          "Verify your email address before submitting a licence",
          403,
        );
      }

      const pendingLicence = await tx.professionalLicence.findFirst({
        where: {
          userId,
          kind: input.kind,
          status: "PENDING_VERIFICATION",
        },
        select: {
          id: true,
        },
      });

      if (pendingLicence) {
        throw new AppError(
          `You already have a pending ${input.kind} licence submission`,
          409,
        );
      }

      const licenceNumber = input.licenceNumber.trim();

      if (!licenceNumber) {
        throw new AppError("Licence number is required", 400);
      }

      if (
        input.issuedAt &&
        input.expiresAt &&
        input.expiresAt <= input.issuedAt
      ) {
        throw new AppError(
          "Licence expiry date must be later than its issue date",
          400,
        );
      }

      return tx.professionalLicence.create({
        data: {
          kind: input.kind,
          issuer: "REAC",
          licenceNumber,
          issuedAt: input.issuedAt,
          expiresAt: input.expiresAt,
          userId,
          status: "PENDING_VERIFICATION",
        },
        select: {
          id: true,
          kind: true,
          issuer: true,
          licenceNumber: true,
          status: true,
          issuedAt: true,
          expiresAt: true,
          userId: true,
          createdAt: true,
        },
      });
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      throw new AppError(
        "This licence number has already been registered",
        409,
      );
    }

    throw error;
  }
}

/**
 * Retrieve the authenticated user's individual professional licences.
 */
export async function getMyProfessionalLicences(userId: string) {
  return prisma.professionalLicence.findMany({
    where: {
      userId,
      kind: {
        in: ["AGENT", "BROKER"],
      },
    },
    select: {
      id: true,
      kind: true,
      issuer: true,
      licenceNumber: true,
      status: true,
      issuedAt: true,
      expiresAt: true,
      reviewedAt: true,
      rejectionReason: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}
