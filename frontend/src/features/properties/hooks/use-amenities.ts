
import { useQuery } from "@tanstack/react-query";
import { getSearchableAmenities } from "../api/amenities.api";

export const amenityKeys = {
  all: ["amenities"] as const,
  searchable: () => [...amenityKeys.all, "searchable"] as const,
};

export function useSearchableAmenities() {
  return useQuery({
    queryKey: amenityKeys.searchable(),
    queryFn: getSearchableAmenities,
    staleTime: 1000 * 60 * 5,
  });
}