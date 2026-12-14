
import { api } from "../../../lib/api";
import type { ApiResponse } from "../../auth/auth.types";
import type { Listing } from "../../properties/api/listings.api";

export interface Favorite {
  userId: string;
  listingId: string;
  createdAt: string;
}

export interface FavoriteListItem extends Favorite {
  listing: Listing;
}

export interface FavoriteStatus {
  isFavorited: boolean;
  createdAt: string | null;
}

export interface FavoritePagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface FavoriteListResponse {
  favorites: FavoriteListItem[];
  pagination: FavoritePagination;
}

export interface GetFavoritesParams {
  page?: number;
  limit?: number;
}

interface FavoriteDeleteResponse {
  success: boolean;
  message: string;
}

export const favoritesApi = {
  getAll: async (params: GetFavoritesParams = {}) => {
    const { data } = await api.get<ApiResponse<FavoriteListResponse>>(
      "/favorites",
      { params },
    );

    return data.data;
  },

  getStatus: async (listingId: string) => {
    const { data } = await api.get<ApiResponse<FavoriteStatus>>(
      `/favorites/${listingId}`,
    );

    return data.data;
  },

  add: async (listingId: string) => {
    const { data } = await api.post<ApiResponse<Favorite>>(
      `/favorites/${listingId}`,
    );

    return data.data;
  },

  remove: async (listingId: string) => {
    const { data } = await api.delete<FavoriteDeleteResponse>(
      `/favorites/${listingId}`,
    );

    return data;
  },
};
