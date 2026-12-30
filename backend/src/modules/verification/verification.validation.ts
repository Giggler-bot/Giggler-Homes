import { z } from "zod";

const identityDocumentTypes = [
  "NATIONAL_ID",
  "PASSPORT",
  "VOTERS_ID",
  "DRIVERS_LICENSE",
] as const;

const verificationDocumentTypes = [
  "NATIONAL_ID",
  "PASSPORT",
  "VOTERS_ID",
  "DRIVERS_LICENSE",
  "PROPERTY_DEED",
  "UTILITY_BILL",
  "LEASE_AGREEMENT",
  "BUSINESS_REGISTRATION",
] as const;

export const createUserVerificationSchema = z.object({
  body: z.object({
    idType: z.enum(identityDocumentTypes),
    idNumber: z.string().trim().min(1).max(100),
  }),
});

const ownershipDocumentTypes = [
  "PROPERTY_DEED",
  "UTILITY_BILL",
  "LEASE_AGREEMENT",
] as const;

export const createOwnershipVerificationSchema = z.object({
  params: z.object({
    propertyId: z.uuid(),
  }),

  body: z.object({
    proofType: z.enum(ownershipDocumentTypes),
  }),
});

export const ownershipPropertyIdSchema = z.object({
  params: z.object({
    propertyId: z.uuid(),
  }),
});

const businessTypes = ["AGENCY", "HOTEL"] as const;

export const createBusinessVerificationSchema = z.object({
  body: z.object({
    businessType: z.enum(businessTypes),
    businessName: z.string().trim().min(1).max(200),
    registrationNumber: z.string().trim().min(1).max(100),
  }),
});

export const verificationIdSchema = z.object({
  params: z.object({
    verificationId: z.cuid(),
  }),
});

export const rejectVerificationSchema = z.object({
  params: z.object({
    verificationId: z.cuid(),
  }),

  body: z.object({
    rejectionReason: z
      .string()
      .trim()
      .min(1, "Rejection reason is required")
      .max(1000, "Rejection reason must not exceed 1000 characters"),
  }),
});

export const verificationDocumentUploadSchema = z.object({
  params: z.object({
    verificationId: z.cuid(),
  }),
  body: z.object({
    docType: z.enum(verificationDocumentTypes),
  }),
});

export const getVerificationDocumentSchema = z.object({
  params: z.object({
    documentId: z.cuid(),
  })
})

export const verificationQueuePaginationSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
});

export const agencyFirmLicenceDocumentUploadSchema = z.object({
  params: z.object({
    agencyId: z.uuid(),
    licenceId: z.uuid(),
  }),
  body: z.object({
    docType: z.literal("REAC_LICENCE"),
  }),
});

export const individualProfessionalLicenceDocumentUploadSchema =
  z.object({
    params: z.object({
      licenceId: z.uuid(),
    }),
    body: z.object({
      docType: z.literal("REAC_LICENCE"),
    }),
  });