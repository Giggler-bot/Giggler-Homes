
import { z } from "zod";
import {
  GhanaRegion,
  LocationLevel,
} from "../../generated/prisma/enums.js";

export const getLocationChildrenSchema = z.object({
  params: z.object({
    locationId: z.uuid(),
  }),
});

export const searchLocationsSchema = z.object({
  query: z.object({
    q: z.string().trim().min(1).max(100),
    region: z.enum(GhanaRegion).optional(),
    level: z
      .enum([LocationLevel.DISTRICT, LocationLevel.AREA])
      .optional(),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
});
