import { z } from "zod";

export const createRepresentationRequestSchema = z.object({
  body: z.object({
    propertyId: z.uuid(),
  }).strict(),

  params: z.object({
    agencyId: z.uuid(),
  }).strict(),

  query: z.object({}).strict(),
}).strict();


export const decideRepresentationRequestSchema = z.object({
  body: z.object({
    decision: z.enum(["APPROVE", "DECLINE"]),
  }).strict(),

  params: z.object({
    representationId: z.uuid(),
  }).strict(),

  query: z.object({}).strict(),
}).strict();


export const getAgencyRepresentationsSchema = z.object({
  params: z.object({
    agencyId: z.uuid(),
  }).strict(),
  body: z.object({}).strict(),
  query: z.object({}).strict(),
}).strict();

export const getPropertyRepresentationRequestsSchema = z.object({
  params: z.object({
    propertyId: z.uuid(),
  }).strict(),
  body: z.object({}).strict(),
  query: z.object({}).strict(),
}).strict();

export const getRepresentationDetailsSchema = z.object({
  params: z.object({
    representationId: z.uuid(),
  }).strict(),
  body: z.object({}).strict(),
  query: z.object({}).strict(),
}).strict();

export const assignRepresentationSchema = z.object({
  params: z.object({
    representationId: z.uuid(),
  }).strict(),
  body: z.object({
    memberId: z.uuid().nullable(),
  }).strict(),
  query: z.object({}).strict(),
}).strict();



export const revokeRepresentationSchema = z.object({
  params: z.object({
    representationId: z.uuid(),
  }).strict(),
  body: z.object({}).strict(),
  query: z.object({}).strict(),
}).strict();
