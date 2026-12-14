import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { favoritesApi } from "../api/favorites.api";

export const favoriteKeys = {
  all: ["favorites"] as const,

  lists: () => [...favoriteKeys.all, "lists"] as const,

  list: (params: { page?: number; limit?: number }) =>
    [...favoriteKeys.lists(), params] as const,

  statuses: () => [...favoriteKeys.all, "status"] as const,

  status: (listingId: string) =>
    [...favoriteKeys.statuses(), listingId] as const,
};

// check whether a listing is favorited
export function useFavoriteStatus(listingId: string, enabled = true) {
  return useQuery({
    queryKey: favoriteKeys.status(listingId),
    queryFn: () => favoritesApi.getStatus(listingId),
    enabled: enabled && Boolean(listingId),
    staleTime: 1000 * 60,
  });
}

// Retrieve the authenticated user's favorites
export function useFavorites(
  params: { page?: number; limit?: number } = {},
  enabled = true,
) {
  return useQuery({
    queryKey: favoriteKeys.list(params),
    queryFn: () => favoritesApi.getAll(params),
    enabled,
    staleTime: 1000 * 60,
  });
}

// Add a favorite
export function useAddFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: favoritesApi.add,

    onSuccess: (_, listingId) => {
      queryClient.invalidateQueries({
        queryKey: favoriteKeys.status(listingId),
      });

      queryClient.invalidateQueries({
        queryKey: favoriteKeys.lists(),
      });
    },
  });
}

// Remove a favorite
export function useRemoveFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: favoritesApi.remove,

    onSuccess: (_, listingId) => {
      queryClient.invalidateQueries({
        queryKey: favoriteKeys.status(listingId),
      });

      queryClient.invalidateQueries({
        queryKey: favoriteKeys.lists(),
      });
    },
  });
}
