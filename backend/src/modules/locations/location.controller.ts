
import type { Request, Response, RequestHandler } from "express";

import {
  getRegions,
  getLocationChildren,
  searchLocations,
} from "./location.service.js";

import {
  GhanaRegion,
  LocationLevel,
} from "../../generated/prisma/enums.js";

// Get all Ghana regions
export async function getRegionsController(
  _req: Request,
  res: Response,
) {
  const regions = await getRegions();

  res.status(200).json({
    success: true,
    message: "Regions retrieved successfully",
    data: regions,
  });
}

// Get children of a location
export async function getLocationChildrenController(
  req: Request<{ locationId: string }>,
  res: Response,
) {
  const result = await getLocationChildren(req.params.locationId);

  res.status(200).json({
    success: true,
    message: "Location children retrieved successfully",
    data: result,
  });
}

// Search districts and areas
type SearchLocationsQuery = {
  q: string;
  region?: GhanaRegion;
  level?: LocationLevel;
  limit?: number;
};

export const searchLocationsController: RequestHandler = async (
  req,
  res,
) => {
  const { q, region, level, limit } =
    req.query as unknown as SearchLocationsQuery;

  const locations = await searchLocations({
    query: q,
    region,
    level,
    limit,
  });

  res.status(200).json({
    success: true,
    message: "Locations retrieved successfully",
    data: locations,
  });
};
