import crypto from "crypto";
import { Readable } from "stream";

import { v2 as cloudinary } from "cloudinary";

import { AppError } from "../common/errors/AppError.js";
import { prisma } from "../lib/prisma.js";
import {
  VerificationDocumentType,
  VerificationAuditAction,
  VerificationAuditActorType,
  VerificationAuditKind,
  VerificationAuditReason,
} from "../generated/prisma/enums.js";

import { createVerificationAuditLog } from "./verification-audit.service.js";

type VerificationDocumentParent =
  | {
      type: "USER";
      verificationId: string;
    }
  | {
      type: "OWNERSHIP";
      verificationId: string;
    }
  | {
      type: "BUSINESS";
      verificationId: string;
    };

interface UploadVerificationDocumentParams {
  buffer: Buffer;
  mimeType: string;
}

interface UploadedVerificationDocument {
  storageKey: string;
  resourceType: string;
  format?: string;
}

interface UploadAndCreateVerificationDocumentParams {
  parent: VerificationDocumentParent;
  userId: string;
  docType: VerificationDocumentType;
  buffer: Buffer;
  mimeType: string;
}

const allowedDocumentTypes = {
  USER: ["NATIONAL_ID", "PASSPORT", "VOTERS_ID", "DRIVERS_LICENSE"],

  OWNERSHIP: ["PROPERTY_DEED", "UTILITY_BILL", "LEASE_AGREEMENT"],

  BUSINESS: ["BUSINESS_REGISTRATION"],
} as const;

const isAllowedDocumentType = (
  verificationType: VerificationDocumentParent["type"],
  docType: VerificationDocumentType,
): boolean => {
  return (allowedDocumentTypes[verificationType] as readonly string[]).includes(
    docType,
  );
};

const verificationFileExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

const authorizeVerificationDocumentUploadInTransaction = async (
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  parent: VerificationDocumentParent,
  userId: string,
) => {
  if (parent.type === "USER") {
    const lockedRows = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "userVerification"
      WHERE "id" = ${parent.verificationId}
      FOR UPDATE
    `;

    if (lockedRows.length === 0) {
      throw new AppError("User verification not found", 404);
    }

    const verification = await tx.userVerification.findUnique({
      where: { id: parent.verificationId },
      select: {
        userId: true,
        status: true,
      },
    });

    if (!verification) {
      throw new AppError("User verification not found", 404);
    }

    if (verification.userId !== userId) {
      throw new AppError(
        "Unauthorized to upload document for this verification",
        403,
      );
    }

    if (verification.status !== "PENDING") {
      throw new AppError(
        "Documents can only be uploaded while verification is pending",
        409,
      );
    }

    return;
  }

  if (parent.type === "OWNERSHIP") {
    // Read the property ID so we can acquire locks in a consistent order:
    // Property first, then OwnershipVerification.
    const initialVerification = await tx.ownershipVerification.findUnique({
      where: { id: parent.verificationId },
      select: { propertyId: true },
    });

    if (!initialVerification) {
      throw new AppError("Ownership verification not found", 404);
    }

    const lockedProperties = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "Property"
      WHERE "id" = ${initialVerification.propertyId}
      FOR UPDATE
    `;

    if (lockedProperties.length === 0) {
      throw new AppError("Property not found", 404);
    }

    const lockedVerifications = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "OwnershipVerification"
      WHERE "id" = ${parent.verificationId}
      FOR UPDATE
    `;

    if (lockedVerifications.length === 0) {
      throw new AppError("Ownership verification not found", 404);
    }

    const verification = await tx.ownershipVerification.findUnique({
      where: { id: parent.verificationId },
      include: {
        property: {
          select: {
            ownerId: true,
            deletedAt: true,
          },
        },
      },
    });

    if (!verification) {
      throw new AppError("Ownership verification not found", 404);
    }

    if (verification.property.ownerId !== userId) {
      throw new AppError(
        "You are not authorized to upload documents for this verification",
        403,
      );
    }

    if (verification.property.deletedAt) {
      throw new AppError("Cannot upload documents for a deleted property", 404);
    }

    if (verification.status !== "PENDING") {
      throw new AppError(
        "Documents can only be uploaded while verification is pending",
        409,
      );
    }

    return;
  }

  const lockedRows = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id"
    FROM "BusinessVerification"
    WHERE "id" = ${parent.verificationId}
    FOR UPDATE
  `;

  if (lockedRows.length === 0) {
    throw new AppError("Business verification not found", 404);
  }

  const verification = await tx.businessVerification.findUnique({
    where: { id: parent.verificationId },
    select: {
      ownerId: true,
      status: true,
    },
  });

  if (!verification) {
    throw new AppError("Business verification not found", 404);
  }

  if (verification.ownerId !== userId) {
    throw new AppError(
      "You are not authorized to upload documents for this verification",
      403,
    );
  }

  if (verification.status !== "PENDING") {
    throw new AppError(
      "Documents can only be uploaded while verification is pending",
      409,
    );
  }
};

/**
 * Upload a verification document to private Cloudinary storage.
 *
 * Verification documents are stored as:
 * - resource_type: raw
 * - type: authenticated
 *
 * The returned storageKey is the internal Cloudinary identifier.
 * No public URL is returned.
 */

export const uploadVerificationDocument = async ({
  buffer,
  mimeType,
}: UploadVerificationDocumentParams): Promise<UploadedVerificationDocument> => {
  const format = verificationFileExtensions[mimeType];

  if (!format) {
    throw new AppError("Unsupported verification document format", 400);
  }

  const storageKey = `giggler-homes/verifications/${crypto.randomUUID()}.${format}`;

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        public_id: storageKey,
        resource_type: "raw",
        type: "authenticated",
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        if (!result) {
          return reject(new Error("Cloudinary upload returned no result"));
        }

        resolve({
          storageKey: result.public_id,
          resourceType: result.resource_type,
          format,
        });
      },
    );

    Readable.from(buffer).pipe(uploadStream);
  });
};

/**
 * Delete a verification document from private Cloudinary storage.
 */
export const deleteVerificationDocument = async (
  storageKey: string,
): Promise<void> => {
  await cloudinary.uploader.destroy(storageKey, {
    resource_type: "raw",
    type: "authenticated",
  });
};

/**
 * Upload a document to Cloudinary and then create its
 * VerificationDocument database record.
 *
 * If Cloudinary succeeds but Prisma fails, the uploaded
 * Cloudinary object is deleted to prevent orphaned files.
 */

export const uploadAndCreateVerificationDocument = async ({
  parent,
  userId,
  docType,
  buffer,
  mimeType,
}: UploadAndCreateVerificationDocumentParams) => {
  if (!isAllowedDocumentType(parent.type, docType)) {
    throw new AppError(
      "Document type is not allowed for this verification",
      400,
    );
  }

  // Cloudinary upload happens before opening the database transaction.
  const uploaded = await uploadVerificationDocument({ buffer, mimeType });

  try {
    const document = await prisma.$transaction(
      async (tx) => {
        // Recheck authorization while holding the relevant row locks.
        await authorizeVerificationDocumentUploadInTransaction(
          tx,
          parent,
          userId,
        );

        const data = {
          storageKey: uploaded.storageKey,
          fileUrl: null,
          format: uploaded.format,
          docType,

          ...(parent.type === "USER"
            ? { userVerificationId: parent.verificationId }
            : {}),

          ...(parent.type === "OWNERSHIP"
            ? { ownershipVerificationId: parent.verificationId }
            : {}),

          ...(parent.type === "BUSINESS"
            ? { businessVerificationId: parent.verificationId }
            : {}),
        };

        return tx.verificationDocument.create({ data });
      },
      {
        maxWait: 5000,
        timeout: 10000,
      },
    );

    return document;
  } catch (error) {
    // The upload succeeded, but the database operation failed.
    // Remove the Cloudinary asset to prevent an orphaned file.
    try {
      await deleteVerificationDocument(uploaded.storageKey);
    } catch (cleanupError) {
      console.error(
        "Failed to clean up verification document after database failure",
        {
          storageKey: uploaded.storageKey,
          error: cleanupError,
        },
      );
    }

    throw error;
  }
};

export const authorizeUserVerificationDocumentUpload = async (
  verificationId: string,
  userId: string,
) => {
  const verification = await prisma.userVerification.findUnique({
    where: { id: verificationId },
    select: {
      id: true,
      userId: true,
      status: true,
    },
  });

  if (!verification) {
    throw new AppError("User verification not found", 404);
  }

  if (verification.userId !== userId) {
    throw new AppError(
      "Unauthorized to upload document for this verification",
      403,
    );
  }

  if (verification.status !== "PENDING") {
    throw new AppError(
      "Documents can only be uploaded while verification is pending",
      409,
    );
  }

  return verification;
};

export const authorizeOwnershipVerificationDocumentUpload = async (
  verificationId: string,
  userId: string,
) => {
  const verification = await prisma.ownershipVerification.findUnique({
    where: { id: verificationId },
    include: {
      property: {
        select: {
          ownerId: true,
          deletedAt: true,
        },
      },
    },
  });

  if (!verification) {
    throw new AppError("Ownership verification not found", 404);
  }

  if (verification.property.ownerId !== userId) {
    throw new AppError(
      "You are not authorized to upload documents for this verification",
      403,
    );
  }

  if (verification.property.deletedAt) {
    throw new AppError("Cannot upload documents for a deleted property", 404);
  }

  if (verification.status !== "PENDING") {
    throw new AppError(
      "Documents can only be uploaded while verification is pending",
      409,
    );
  }

  return verification;
};

export const authorizeBusinessVerificationDocumentUpload = async (
  verificationId: string,
  userId: string,
) => {
  const verification = await prisma.businessVerification.findUnique({
    where: { id: verificationId },
    select: {
      id: true,
      ownerId: true,
      status: true,
    },
  });

  if (!verification) {
    throw new AppError("Business verification not found", 404);
  }

  if (verification.ownerId !== userId) {
    throw new AppError(
      "You are not authorized to upload documents for this verification",
      403,
    );
  }

  if (verification.status !== "PENDING") {
    throw new AppError(
      "Documents can only be uploaded while verification is pending",
      409,
    );
  }

  return verification;
};

export const uploadUserVerificationDocument = async ({
  verificationId,
  userId,
  docType,
  buffer,
  mimeType,
}: {
  verificationId: string;
  userId: string;
  docType: VerificationDocumentType;
  buffer: Buffer;
  mimeType: string;
}) => {
  await authorizeUserVerificationDocumentUpload(verificationId, userId);

  return uploadAndCreateVerificationDocument({
    parent: {
      type: "USER",
      verificationId,
    },
    userId,
    docType,
    buffer,
    mimeType,
  });
};

export const uploadOwnershipVerificationDocument = async ({
  verificationId,
  userId,
  docType,
  buffer,
  mimeType,
}: {
  verificationId: string;
  userId: string;
  docType: VerificationDocumentType;
  buffer: Buffer;
  mimeType: string;
}) => {
  await authorizeOwnershipVerificationDocumentUpload(verificationId, userId);

  return uploadAndCreateVerificationDocument({
    parent: {
      type: "OWNERSHIP",
      verificationId,
    },
    userId,
    docType,
    buffer,
    mimeType,
  });
};

export const uploadBusinessVerificationDocument = async ({
  verificationId,
  userId,
  docType,
  buffer,
  mimeType,
}: {
  verificationId: string;
  userId: string;
  docType: VerificationDocumentType;
  buffer: Buffer;
  mimeType: string;
}) => {
  await authorizeBusinessVerificationDocumentUpload(verificationId, userId);

  return uploadAndCreateVerificationDocument({
    parent: {
      type: "BUSINESS",
      verificationId,
    },
    userId,
    docType,
    buffer,
    mimeType,
  });
};

/**
 * Upload the REAC licence document belonging to an agency's FIRM licence.
 * Only an active agency OWNER can upload it.
 */
export const uploadAgencyFirmLicenceDocument = async ({
  agencyId,
  licenceId,
  userId,
  buffer,
  mimeType,
}: {
  agencyId: string;
  licenceId: string;
  userId: string;
  buffer: Buffer;
  mimeType: string;
}) => {
  // Upload to private Cloudinary storage first.
  const uploaded = await uploadVerificationDocument({ buffer, mimeType });

  try {
    const document = await prisma.$transaction(
      async (tx) => {
        // Lock agency first, then licence, and recheck authorization.
        const agencyRows = await tx.$queryRaw<{ id: string }[]>`
          SELECT "id"
          FROM "Agency"
          WHERE "id" = ${agencyId}
          FOR UPDATE
        `;

        if (agencyRows.length === 0) {
          throw new AppError("Agency not found", 404);
        }

        const licenceRows = await tx.$queryRaw<{ id: string }[]>`
          SELECT "id"
          FROM "ProfessionalLicence"
          WHERE "id" = ${licenceId}
          FOR UPDATE
        `;

        if (licenceRows.length === 0) {
          throw new AppError("Professional licence not found", 404);
        }

        const licence = await tx.professionalLicence.findUnique({
          where: { id: licenceId },
          include: {
            agency: {
              select: {
                id: true,
                status: true,
                deletedAt: true,
                members: {
                  where: {
                    userId,
                    role: "OWNER",
                    status: "ACTIVE",
                  },
                  select: { id: true },
                },
              },
            },
          },
        });

        if (!licence || licence.agencyId !== agencyId) {
          throw new AppError(
            "Professional licence not found for this agency",
            404,
          );
        }

        if (licence.kind !== "FIRM" || !licence.agency) {
          throw new AppError(
            "This document can only be uploaded for an agency FIRM licence",
            400,
          );
        }

        if (licence.agency.deletedAt) {
          throw new AppError("Agency not found", 404);
        }

        if (
          licence.agency.status === "SUSPENDED" ||
          licence.agency.status === "CLOSED"
        ) {
          throw new AppError(
            "Documents cannot be uploaded for a suspended or closed agency",
            409,
          );
        }

        if (licence.agency.members.length === 0) {
          throw new AppError(
            "Only an active agency OWNER can upload its FIRM licence document",
            403,
          );
        }

        if (licence.status !== "PENDING_VERIFICATION") {
          throw new AppError(
            "Documents can only be uploaded while the licence is pending verification",
            409,
          );
        }

        return tx.verificationDocument.create({
          data: {
            storageKey: uploaded.storageKey,
            fileUrl: null,
            format: uploaded.format,
            docType: "REAC_LICENCE",
            professionalLicenceId: licence.id,
          },
        });
      },
      {
        maxWait: 5000,
        timeout: 10000,
      },
    );

    return document;
  } catch (error) {
    // Prevent orphaned Cloudinary files if the database operation fails.
    try {
      await deleteVerificationDocument(uploaded.storageKey);
    } catch (cleanupError) {
      console.error(
        "Failed to clean up agency FIRM licence document after database failure",
        {
          storageKey: uploaded.storageKey,
          error: cleanupError,
        },
      );
    }

    throw error;
  }
};

/**
 * Upload the REAC licence document belonging to an individual
 * AGENT or BROKER professional licence.
 *
 * Only the registered licence holder can upload it.
 */
export const uploadIndividualProfessionalLicenceDocument = async ({
  licenceId,
  userId,
  buffer,
  mimeType,
}: {
  licenceId: string;
  userId: string;
  buffer: Buffer;
  mimeType: string;
}) => {
  const uploaded = await uploadVerificationDocument({ buffer, mimeType });

  try {
    const document = await prisma.$transaction(
      async (tx) => {
        const licenceRows = await tx.$queryRaw<{ id: string }[]>`
          SELECT "id"
          FROM "ProfessionalLicence"
          WHERE "id" = ${licenceId}
          FOR UPDATE
        `;

        if (licenceRows.length === 0) {
          throw new AppError("Professional licence not found", 404);
        }

        const licence = await tx.professionalLicence.findUnique({
          where: { id: licenceId },
          select: {
            id: true,
            kind: true,
            userId: true,
            status: true,
          },
        });

        if (!licence) {
          throw new AppError("Professional licence not found", 404);
        }

        if (licence.kind !== "AGENT" && licence.kind !== "BROKER") {
          throw new AppError(
            "This document can only be uploaded for an individual professional licence",
            400,
          );
        }

        if (licence.userId !== userId) {
          throw new AppError(
            "You are not authorized to upload documents for this licence",
            403,
          );
        }

        if (licence.status !== "PENDING_VERIFICATION") {
          throw new AppError(
            "Documents can only be uploaded while the licence is pending verification",
            409,
          );
        }

        return tx.verificationDocument.create({
          data: {
            storageKey: uploaded.storageKey,
            fileUrl: null,
            format: uploaded.format,
            docType: "REAC_LICENCE",
            professionalLicenceId: licence.id,
          },
        });
      },
      {
        maxWait: 5000,
        timeout: 10000,
      },
    );

    return document;
  } catch (error) {
    try {
      await deleteVerificationDocument(uploaded.storageKey);
    } catch (cleanupError) {
      console.error(
        "Failed to clean up individual professional licence document after database failure",
        {
          storageKey: uploaded.storageKey,
          error: cleanupError,
        },
      );
    }

    throw error;
  }
};

export const getVerificationDocumentDownloadUrl = async (
  documentId: string,
  userId: string,
  isAdmin: boolean,
  ipAddress: string | null,
  userAgent: string | null,
) => {
  return prisma.$transaction(async (tx) => {
    const document = await tx.verificationDocument.findUnique({
      where: { id: documentId },
      include: {
        userVerification: {
          select: {
            id: true,
            userId: true,
          },
        },
        ownershipVerification: {
          select: {
            id: true,
            submittedById: true,
            property: {
              select: {
                ownerId: true,
              },
            },
          },
        },
        businessVerification: {
          select: {
            id: true,
            ownerId: true,
          },
        },
        professionalLicence: {
          select: {
            id: true,
            kind: true,
            agencyId: true,
            userId: true,
            agency: {
              select: {
                id: true,
                deletedAt: true,
                members: {
                  where: {
                    userId,
                    role: "OWNER",
                    status: "ACTIVE",
                  },
                  select: {
                    id: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!document) {
      throw new AppError("Verification document not found", 404);
    }

    let verificationKind: VerificationAuditKind;
    let verificationId: string;
    let subjectUserId: string | undefined;
    let subjectAgencyId: string | undefined;
    let isAuthorized = isAdmin;

    if (document.userVerification) {
      verificationKind = VerificationAuditKind.USER;
      verificationId = document.userVerification.id;
      subjectUserId = document.userVerification.userId;

      isAuthorized =
        isAuthorized || document.userVerification.userId === userId;
        
    } else if (document.ownershipVerification) {
      verificationKind = VerificationAuditKind.OWNERSHIP;
      verificationId = document.ownershipVerification.id;
      subjectUserId = document.ownershipVerification.property.ownerId;

      // Preserve the existing authorization rule.
      isAuthorized =
        isAuthorized || document.ownershipVerification.submittedById === userId;

    } else if (document.businessVerification) {
      verificationKind = VerificationAuditKind.BUSINESS;
      verificationId = document.businessVerification.id;
      subjectUserId = document.businessVerification.ownerId;

      isAuthorized =
        isAuthorized || document.businessVerification.ownerId === userId;

    } else if (document.professionalLicence) {
      const licence = document.professionalLicence;

      verificationKind = VerificationAuditKind.LICENCE;
      verificationId = licence.id;

      if (licence.kind === "FIRM") {
        if (!licence.agencyId || !licence.agency) {
          throw new AppError("Invalid agency FIRM licence document", 500);
        }

        if (licence.agency.deletedAt && !isAdmin) {
          throw new AppError("Agency not found", 404);
        }

        subjectAgencyId = licence.agencyId;

        isAuthorized = isAuthorized || licence.agency.members.length > 0;
      } else if (licence.kind === "AGENT" || licence.kind === "BROKER") {
        if (!licence.userId) {
          throw new AppError(
            "Invalid individual professional licence document",
            500,
          );
        }

        subjectUserId = licence.userId;

        isAuthorized = isAuthorized || licence.userId === userId;
      } else {
        throw new AppError("Unsupported professional licence document", 500);
      }
    } else {
      throw new AppError(
        "Verification document is not linked to a verification record",
        500,
      );
    }

    if (!isAuthorized) {
      throw new AppError(
        "You are not authorized to access this verification document",
        403,
      );
    }

    if (!document.format) {
      throw new AppError("Document format is unavailable for download", 409);
    }

    const expiresAt = Math.floor(Date.now() / 1000) + 300;

    const downloadUrl = cloudinary.utils.private_download_url(
      document.storageKey,
      document.format,
      {
        resource_type: "raw",
        type: "authenticated",
        expires_at: expiresAt,
      },
    );

    await createVerificationAuditLog(
      {
        actorId: userId,
        actorType: isAdmin
          ? VerificationAuditActorType.ADMIN
          : VerificationAuditActorType.USER,
        ...(subjectAgencyId
          ? { subjectAgencyId }
          : { subjectUserId: subjectUserId! }),
        verificationKind,
        verificationId,
        documentId: document.id,
        action: VerificationAuditAction.DOCUMENT_URL_ISSUED,
        ...(isAdmin ? { reason: VerificationAuditReason.REVIEW } : {}),
        ipAddress,
        userAgent,
      },
      tx,
    );

    return {
      id: document.id,
      docType: document.docType,
      uploadedAt: document.uploadedAt,
      downloadUrl,
      expiresAt,
    };
  });
};
