
import { api } from "../../../lib/api";

export type LocationLevel = "REGION" | "DISTRICT" | "AREA";

export type GhanaRegion =
  | "AHAFO"
  | "ASHANTI"
  | "BONO"
  | "BONO_EAST"
  | "CENTRAL"
  | "EASTERN"
  | "GREATER_ACCRA"
  | "NORTH_EAST"
  | "NORTHERN"
  | "OTI"
  | "SAVANNAH"
  | "UPPER_EAST"
  | "UPPER_WEST"
  | "VOLTA"
  | "WESTERN"
  | "WESTERN_NORTH";

export interface Region {
  id: string;
  region: GhanaRegion;
  slug: string;
}

export interface Location {
  id: string;
  region: GhanaRegion;
  level: LocationLevel;
  district: string | null;
  area: string | null;
  parentId?: string | null;
  slug: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface LocationChildrenResponse {
  parent: Omit<Location, "parentId" | "slug">;
  children: Location[];
}

export interface SearchLocationsParams {
  q: string;
  region?: GhanaRegion;
  level?: "DISTRICT" | "AREA";
  limit?: number;
}

// Retrieve all Ghana regions
export async function getRegions(): Promise<Region[]> {
  const response = await api.get<ApiResponse<Region[]>>(
    "/locations/regions",
  );

  return response.data.data;
}

// Retrieve districts or areas under a location
export async function getLocationChildren(
  locationId: string,
): Promise<LocationChildrenResponse> {
  const response = await api.get<ApiResponse<LocationChildrenResponse>>(
    `/locations/${locationId}/children`,
  );

  return response.data.data;
}

// Search districts and areas
export async function searchLocations(
  params: SearchLocationsParams,
): Promise<Location[]> {
  const response = await api.get<ApiResponse<Location[]>>(
    "/locations/search",
    { params },
  );

  return response.data.data;
}
