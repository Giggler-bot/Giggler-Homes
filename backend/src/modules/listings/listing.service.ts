import {
  Prisma,
  GhanaRegion,
  ListingType,
  RentPeriod,
} from "../../generated/prisma/client.js";
import { AppError } from "../../common/errors/AppError.js";
import { prisma } from "../../lib/prisma.js";

type createListingInput = {
  userId: string;
  propertyId: string;
  listingType: "RENT" | "SALE" | "SHORT_STAY" | "LEASE";
  price: number;
  currency: string;
  rentPeriod?: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
  negotiable: boolean;
  expiresAt?: Date;
};

export async function createListing(input: createListingInput) {
  const {
    userId,
    propertyId,
    listingType,
    price,
    currency,
    rentPeriod,
    negotiable,
    expiresAt,
  } = input;

  return prisma.$transaction(async (tx) => {
    // Lock the property to serialize listing creation with soft deletion.
    const properties = await tx.$queryRaw<
      {
        id: string;
        ownerId: string;
        deletedAt: Date | null;
        isAvailable: boolean;
      }[]
    >`
      SELECT "id", "ownerId", "deletedAt", "isAvailable"
      FROM "Property"
      WHERE "id" = ${propertyId}
      FOR UPDATE
    `;

    const property = properties[0];

    if (!property) {
      throw new AppError("Property not found", 404);
    }

    if (property.deletedAt) {
      throw new AppError("This property is no longer available", 404);
    }

    if (property.ownerId !== userId) {
      throw new AppError(
        "You are not authorized to create a listing for this property",
        403,
      );
    }

    if (!property.isAvailable) {
      throw new AppError("This property is currently unavailable", 400);
    }

    return tx.listing.create({
      data: {
        propertyId,
        listingType,
        price,
        currency,
        rentPeriod,
        negotiable,
        expiresAt,
      },
    });
  });
}

type GetActiveListingsFilters = {
  page: number;
  limit: number;
  listingType?: ListingType;
  locationId?: string;
  propertyTypeId?: string;
  amenityIds?: string[];
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  bathrooms?: number;
  isFurnished?: boolean;
};

async function getLocationHierarchyIds(locationId: string) {
  const location = await prisma.location.findUnique({
    where: { id: locationId },
    select: {
      id: true,
      children: {
        select: {
          id: true,
          children: {
            select: {
              id: true,
            },
          },
        },
      },
    },
  });

  if (!location) {
    throw new AppError("Location not found", 404);
  }

  return [
    location.id,
    ...location.children.flatMap((child) => [
      child.id,
      ...child.children.map((area) => area.id),
    ]),
  ];
}


export async function getActiveListings(filters: GetActiveListingsFilters) {
  const {
    page,
    limit,
    listingType,
    locationId,
    propertyTypeId,
    amenityIds,
    minPrice,
    maxPrice,
    bedrooms,
    bathrooms,
    isFurnished,
  } = filters;

  const skip = (page - 1) * limit;

  // Validate selected amenities before applying search filters.
  if (amenityIds?.length) {
    const validAmenities = await prisma.amenity.count({
      where: {
        id: {
          in: amenityIds,
        },
        deletedAt: null,
        isSearchable: true,
      },
    });

    if (validAmenities !== amenityIds.length) {
      throw new AppError(
        "One or more selected amenities are invalid or unavailable for search",
        400,
      );
    }
  }

  const locationIds = locationId
    ? await getLocationHierarchyIds(locationId)
    : undefined;

  const propertyFilters: Prisma.PropertyWhereInput = {
    deletedAt: null,

    ...(locationIds && {
      locationId: {
        in: locationIds,
      },
    }),

    ...(propertyTypeId && {
      propertyTypeId,
    }),

    ...(bedrooms !== undefined && {
      bedrooms,
    }),

    ...(bathrooms !== undefined && {
      bathrooms,
    }),

    ...(isFurnished !== undefined && {
      isFurnished,
    }),

    ...(amenityIds?.length && {
      amenity: {
        some: {
          amenityId: {
            in: amenityIds,
          },
          amenity: {
            is: {
              deletedAt: null,
              isSearchable: true,
            },
          },
        },
      },
    }),
  };

  const where: Prisma.ListingWhereInput = {
    status: "ACTIVE",
    deletedAt: null,
    property: propertyFilters,

    ...(listingType && {
      listingType,
    }),

    ...(minPrice !== undefined || maxPrice !== undefined
      ? {
          price: {
            ...(minPrice !== undefined && {
              gte: minPrice,
            }),
            ...(maxPrice !== undefined && {
              lte: maxPrice,
            }),
          },
        }
      : {}),
  };

  const [listings, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      include: {
        property: {
          include: {
            location: true,
            propertyType: {
              include: {
                category: true,
              },
            },
            medias: {
              where: {
                deletedAt: null,
              },
              select: {
                id: true,
                url: true,
                type: true,
                title: true,
                altText: true,
                sortOrder: true,
                isPrimary: true,
              },
              orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            },
          },
        },
      },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      skip,
      take: limit,
    }),

    prisma.listing.count({ where }),
  ]);

  return {
    listings,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}


export async function getActiveListingById(listingId: string) {
  const listing = await prisma.listing.findFirst({
    where: {
      id: listingId,
      status: "ACTIVE",
      deletedAt: null,
      property: {
        deletedAt: null,
      },
    },
    include: {
      property: {
        include: {
          location: true,

          propertyType: {
            include: {
              category: true,
            },
          },
        },
      },
    },
  });

  if (!listing) {
    throw new AppError("Listing not found", 404);
  }

  return listing;
}

type UpdateListingData = {
  price?: number;
  currency?: string;
  rentPeriod?: RentPeriod;
  negotiable?: boolean;
  expiresAt?: Date | null;
};

export async function updateListing(
  listingId: string,
  data: UpdateListingData,
) {
  const listing = await prisma.listing.findUnique({
    where: {
      id: listingId,
    },
    include: {
      property: true,
    },
  });

  if (!listing) {
    throw new AppError("Listing not found", 404);
  }

  if (listing.deletedAt) {
    throw new AppError("This listing has been deleted", 400);
  }
  if (listing.status !== "DRAFT") {
    throw new AppError("Only draft listings can be updated", 400);
  }

  const updatedListing = await prisma.listing.update({
    where: {
      id: listingId,
    },

    data,

    include: {
      property: {
        include: {
          location: true,

          propertyType: {
            include: {
              category: true,
            },
          },
        },
      },
    },
  });

  return updatedListing;
}

export async function submitListingForReview(listingId: string) {
  const listing = await prisma.listing.findUnique({
    where: {
      id: listingId,
    },
    include: {
      property: {
        include: {
          location: true,
          propertyType: true,
        },
      },
    },
  });

  if (!listing) {
    throw new AppError("Listing not found", 404);
  }

  if (listing.deletedAt) {
    throw new AppError("This listing has been deleted", 400);
  }

  if (listing.status !== "DRAFT") {
    throw new AppError("Only draft listings can be submitted for reviw", 400);
  }

  if (!listing.property) {
    throw new AppError("Listing must have a property", 400);
  }

  if (!listing.property.location) {
    throw new AppError("Property must have a location before submission", 400);
  }

  if (listing.price.lte(0)) {
    throw new AppError("Listing price must be greater than zero", 400);
  }

  const rentalListingTypes = ["RENT", "LEASE", "SHORT_STAY"];

  if (rentalListingTypes.includes(listing.listingType) && !listing.rentPeriod) {
    throw new AppError("Rent period is required for this listing type", 400);
  }

  const submitedListing = await prisma.listing.update({
    where: {
      id: listingId,
    },
    data: {
      status: "PENDING_REVIEW",
    },
  });

  return submitedListing;
}

export async function approveListing(listingId: string) {
  const listing = await prisma.listing.findUnique({
    where: {
      id: listingId,
    },
  });

  if (!listing) {
    throw new AppError("Listing not found", 404);
  }

  if (listing.deletedAt) {
    throw new AppError("This listing has been deleted", 400);
  }

  if (listing.status !== "PENDING_REVIEW") {
    throw new AppError("Only listings pending review can be approved", 400);
  }

  const approvedListing = await prisma.listing.update({
    where: {
      id: listingId,
    },
    data: {
      status: "ACTIVE",
      publishedAt: new Date(),
    },
  });

  return approvedListing;
}

export async function rejectListing(listingId: string) {
  const listing = await prisma.listing.findUnique({
    where: {
      id: listingId,
    },
  });

  if (!listing) {
    throw new AppError("Listing not found", 404);
  }

  if (listing.deletedAt) {
    throw new AppError("This listing has been deleted", 400);
  }

  if (listing.status !== "PENDING_REVIEW") {
    throw new AppError("Only listing pending review can be rejected", 400);
  }

  const rejectedListing = await prisma.listing.update({
    where: {
      id: listingId,
    },
    data: {
      status: "REJECTED",
    },
  });

  return rejectedListing;
}

export async function expireListing(listingId: string) {
  const listing = await prisma.listing.findUnique({
    where: {
      id: listingId,
    },
  });

  if (!listing) {
    throw new AppError("Listing not found", 404);
  }

  if (listing.deletedAt) {
    throw new AppError("This listing has been deleted", 400);
  }

  if (listing.status !== "ACTIVE") {
    throw new AppError("Only active listings can expire", 400);
  }

  if (!listing.expiresAt) {
    throw new AppError("This listing does not have an expiration date", 400);
  }

  if (listing.expiresAt > new Date()) {
    throw new AppError("This listing has not reached its expiration date", 400);
  }

  const expiredListing = await prisma.listing.update({
    where: {
      id: listingId,
    },
    data: {
      status: "EXPIRED",
    },
  });

  return expiredListing;
}

export async function markListingAsSold(listingId: string) {
  const listing = await prisma.listing.findUnique({
    where: {
      id: listingId,
    },
  });

  if (!listing) {
    throw new AppError("Listing not found", 404);
  }

  if (listing.deletedAt) {
    throw new AppError("This listing has been deleted", 400);
  }

  if (listing.status !== "ACTIVE") {
    throw new AppError("Only active listings can be marked as sold", 400);
  }

  const soldListing = await prisma.listing.update({
    where: {
      id: listingId,
    },
    data: {
      status: "SOLD",
    },
  });

  return soldListing;
}

export async function markListingAsRented(listingId: string) {
  const listing = await prisma.listing.findUnique({
    where: {
      id: listingId,
    },
  });

  if (!listing) {
    throw new AppError("Listing not found", 404);
  }

  if (listing.deletedAt) {
    throw new AppError("This listing has been deleted", 400);
  }

  if (listing.status !== "ACTIVE") {
    throw new AppError("Only active listings can be marked as rented", 400);
  }

  const rentedListing = await prisma.listing.update({
    where: {
      id: listingId,
    },
    data: {
      status: "RENTED",
    },
  });

  return rentedListing;
}

export async function archiveListing(listingId: string) {
  const listing = await prisma.listing.findUnique({
    where: {
      id: listingId,
    },
  });

  if (!listing) {
    throw new AppError("Listing not found", 404);
  }

  if (listing.deletedAt) {
    throw new AppError("This listing has been deleted", 400);
  }

  const archivableStatuses = [
    "ACTIVE",
    "EXPIRED",
    "SOLD",
    "RENTED",
    "REJECTED",
  ];

  if (!archivableStatuses.includes(listing.status)) {
    throw new AppError(
      "This listing cannot be archived in its current state",
      400,
    );
  }

  const archiveListing = await prisma.listing.update({
    where: {
      id: listingId,
    },
    data: {
      status: "ARCHIVED",
    },
  });

  return archiveListing;
}
