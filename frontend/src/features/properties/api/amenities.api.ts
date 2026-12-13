import { api } from "../../../lib/api";

export interface Amenity {
  id: string;
  name: string;
  icon: string | null;
  category: string | null;
  isSearchable: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// Retrieve active amenities available as property search filters
export async function getSearchableAmenities(): Promise<Amenity[]> {
  const response = await api.get<ApiResponse<Amenity[]>>("/amenities");

  return response.data.data.filter((amenity) => amenity.isSearchable);
}