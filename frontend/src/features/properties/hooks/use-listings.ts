import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getListings,
  type GetListingsParams,
} from "../api/listings.api";

export const listingKeys = {
  all: ["listings"] as const,

  lists: () => [...listingKeys.all, "list"] as const,

  list: (params: GetListingsParams) =>
    [...listingKeys.lists(), params] as const,

  details: () => [...listingKeys.all, "detail"] as const,

  detail: (listingId: string) =>
    [...listingKeys.details(), listingId] as const,
};

export function useListings(
  params: GetListingsParams = {},
  enabled = true,
) {
  return useQuery({
    queryKey: listingKeys.list(params),
    queryFn: () => getListings(params),
    enabled,
    staleTime: 1000 * 60 * 5,
    placeholderData: keepPreviousData,
  });
}
