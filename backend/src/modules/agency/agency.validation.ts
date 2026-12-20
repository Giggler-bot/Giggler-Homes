import { z } from "zod";

// Create agency
export const createAgencySchema = z
  .object({
    body: z
      .object({
        name: z.string().trim().min(2).max(120),
        description: z.string().trim().max(1000).optional(),
        phone: z.string().trim().min(7).max(20).optional(),
        email: z.email().trim().toLowerCase().optional(),
        locationId: z.uuid("Invalid location ID").optional(),
      })
      .strict(),

    params: z.object({}).strict(),
    query: z.object({}).strict(),
  })
  .strict();

// Retrieve the authenticated user's agencies
export const getMyAgenciesSchema = z
  .object({
    params: z.object({}).strict(),
    body: z.object({}).strict(),
    query: z.object({}).strict(),
  })
  .strict();

// Retrieve a specific agency
export const getAgencySchema = z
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

// Update an agency profile
export const updateAgencySchema = z
  .object({
    params: z
      .object({
        agencyId: z.uuid("Invalid agency ID"),
      })
      .strict(),

    body: z
      .object({
        name: z.string().trim().min(2).max(120).optional(),
        description: z.string().trim().max(1000).nullable().optional(),
        phone: z.string().trim().min(7).max(20).nullable().optional(),
        email: z.email().trim().toLowerCase().nullable().optional(),
        locationId: z.uuid("Invalid location ID").nullable().optional(),
      })
      .strict()
      .refine((data) => Object.keys(data).length > 0, {
        message: "At least one agency field must be provided",
      }),

    query: z.object({}).strict(),
  })
  .strict();