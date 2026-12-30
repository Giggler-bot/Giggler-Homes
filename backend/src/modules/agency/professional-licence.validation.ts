
import { z } from "zod";

// Submit an agency FIRM professional licence.
export const submitAgencyFirmLicenceSchema = z
  .object({
    params: z
      .object({
        agencyId: z.uuid("Invalid agency ID"),
      })
      .strict(),

    body: z
      .object({
        licenceNumber: z.string().trim().min(1).max(100),
        issuedAt: z.coerce.date().optional(),
        expiresAt: z.coerce.date().optional(),
      })
      .strict(),

    query: z.object({}).strict(),
  })
  .strict();

// Retrieve an agency's FIRM licence submissions.
export const getAgencyFirmLicencesSchema = z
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



const individualLicenceBodySchema = z
  .object({
    kind: z.enum(["AGENT", "BROKER"]),
    licenceNumber: z.string().trim().min(1).max(100),
    issuedAt: z.coerce.date().optional(),
    expiresAt: z.coerce.date().optional(),
  })
  .strict();

// Submit an individual AGENT or BROKER licence.
export const submitIndividualProfessionalLicenceSchema = z
  .object({
    params: z.object({}).strict(),
    body: individualLicenceBodySchema,
    query: z.object({}).strict(),
  })
  .strict();

// Retrieve the authenticated user's individual licences.
export const getMyProfessionalLicencesSchema = z
  .object({
    params: z.object({}).strict(),
    body: z.object({}).strict(),
    query: z.object({}).strict(),
  })
  .strict();
