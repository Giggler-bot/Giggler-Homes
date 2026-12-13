
import { api } from "../../../lib/api";

export type ListingType = "RENT" | "SALE" | "SHORT_STAY" | "LEASE";

export type ListingStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "ACTIVE"
  | "REJECTED"
  | "EXPIRED"
  | "ARCHIVED"
  | "SOLD"
  | "RENTED"
  | "SUSPENDED"
  | "REMOVED"
  | "PAUSED_FOR_ACCOUNT_DELETION";

export type RentPeriod = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

// Search parameters accepted by GET /listings
export interface GetListingsParams {
  page?: number;
  limit?: number;
  listingType?: ListingType;
  locationId?: string;
  propertyTypeId?: string;
  amenityIds?: string[];
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  bathrooms?: number;
  isFurnished?: boolean;
}

// Media attached to a property
export interface ListingMedia {
  id: string;
  url: string;
  type: "IMAGE" | "VIDEO";
  title: string | null;
  altText: string | null;
  sortOrder: number;
  isPrimary: boolean;
}

// Location returned with a property
export interface ListingLocation {
  id: string;
  region: string;
  level: "REGION" | "DISTRICT" | "AREA";
  district: string | null;
  area: string | null;
  landmark: string | null;
  slug: string;
  parentId: string | null;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ListingPropertyType {
  id: string;
  name: string;
  category: {
    id: string;
    name: string;
    description: string | null;
    createdAt: string;
    updatedAt: string;
  };
}

// Property returned with a listing
export interface ListingProperty {
  id: string;
  ownerId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  bathrooms: number | null;
  bedrooms: number | null;
  deletedAt: string | null;
  permanentDeletionAt: string | null;
  description: string;
  isAvailable: boolean;
  isFeatured: boolean;
  isFurnished: boolean;
  locationId: string;
  parkingSpaces: number | null;
  propertyTypeId: string;
  slug: string;
  squareMeters: number | null;
  toilets: number | null;
  yearBuilt: number | null;
  location: ListingLocation;
  propertyType: ListingPropertyType;
  medias: ListingMedia[];
}

// Listing returned by the API
export interface Listing {
  id: string;
  propertyId: string;
  listingType: ListingType;
  status: ListingStatus;
  price: string;
  currency: string;
  rentPeriod: RentPeriod | null;
  negotiable: boolean;
  isFeatured: boolean;
  availabilityConfirmedAt: string | null;
  publishedAt: string | null;
  expiresAt: string | null;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  property: ListingProperty;
}

export interface ListingsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface GetListingsResponse {
  listings: Listing[];
  pagination: ListingsPagination;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// Retrieve active listings using the supplied filters
export async function getListings(
  params: GetListingsParams = {},
): Promise<GetListingsResponse> {
  const { amenityIds, ...queryParams } = params;

  const response = await api.get<ApiResponse<GetListingsResponse>>(
    "/listings",
    {
      params: {
        ...queryParams,
        ...(amenityIds?.length
          ? { amenityIds: amenityIds.join(",") }
          : {}),
      },
    },
  );

  return response.data.data;
}
