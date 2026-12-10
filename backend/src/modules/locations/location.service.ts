import { LocationLevel, GhanaRegion } from "../../generated/prisma/enums.js";
import { AppError } from "../../common/errors/AppError.js";
import { prisma } from "../../lib/prisma.js";

export async function getRegions() {
  return prisma.location.findMany({
    where: {
      level: LocationLevel.REGION,
      parentId: null,
    },
    select: {
      id: true,
      region: true,
      slug: true,
    },
    orderBy: {
      region: "asc",
    },
  });
}

export async function getLocationChildren(locationId: string) {
  const location = await  prisma.location.findUnique({
    where: {
      id: locationId,
    },
    select: {
      id: true,
      region: true,
      level: true,
      district: true,
      area: true,
      children: {
        select: {
          id: true,
          region: true,
          level: true,
          district: true,
          area: true,
          parentId: true,
          slug: true,
        },
        orderBy: [{ district: "asc" }, { area: "asc" }],
      },
    },
  });

  if (!location) {
    throw new AppError("Location not found", 404);
  }

  return {
    parent: {
      id: location.id,
      region: location.region,
      level: location.level,
      district: location.district,
      area: location.area,
    },
    children: location.children,
  };
}

type SearchLocationsFilters = {
  query: string;
  region?: GhanaRegion;
  level?: LocationLevel;
  limit?: number;
};

export async function searchLocations({
  query,
  region,
  level,
  limit = 10,
}: SearchLocationsFilters) {
  const normalizedQuery = query.trim();

  if (!normalizedQuery) {
    throw new AppError("Search query cannot be empty", 400);
  }

  return prisma.location.findMany({
    where: {
      ...(region && { region }),

      level: level ?? {
        in: [LocationLevel.DISTRICT, LocationLevel.AREA],
      },

      OR: [
        {
          district: {
            contains: normalizedQuery,
            mode: "insensitive",
          },
        },
        {
          area: {
            contains: normalizedQuery,
            mode: "insensitive",
          },
        },
      ],
    },
    select: {
      id: true,
      region: true,
      level: true,
      district: true,
      area: true,
      parentId: true,
      slug: true,
    },
    orderBy: [{ district: "asc" }, { area: "asc" }],
    take: limit,
  });
}
