
import { useQuery } from "@tanstack/react-query";

import {
  getRegions,
  getLocationChildren,
  searchLocations,
  type SearchLocationsParams,
} from "../api/location.api";

// Shared query keys
export const locationKeys = {
  all: ["locations"] as const,

  regions: () => [...locationKeys.all, "regions"] as const,

  children: (locationId: string) =>
    [...locationKeys.all, "children", locationId] as const,

  search: (params: SearchLocationsParams) =>
    [...locationKeys.all, "search", params] as const,
};

// Retrieve all Ghana regions
export function useRegions() {
  return useQuery({
    queryKey: locationKeys.regions(),
    queryFn: getRegions,
    staleTime: 1000 * 60 * 60 * 24,
  });
}

// Retrieve districts or areas under a selected location
export function useLocationChildren(locationId?: string) {
  return useQuery({
    queryKey: locationKeys.children(locationId ?? ""),
    queryFn: () => getLocationChildren(locationId!),
    enabled: Boolean(locationId),
    staleTime: 1000 * 60 * 60,
  });
}

// Search districts and areas
export function useSearchLocations(
  params: SearchLocationsParams,
  enabled = true,
) {
  return useQuery({
    queryKey: locationKeys.search(params),
    queryFn: () => searchLocations(params),
    enabled: enabled && params.q.trim().length >= 2,
    staleTime: 1000 * 60 * 5,
  });
}
