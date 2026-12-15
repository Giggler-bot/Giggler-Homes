import { prisma } from "../../lib/prisma.js";
import { generateSlug } from "../../common/utils/slug.js";
import { AppError } from "../../common/errors/AppError.js";
import { Prisma } from "../../generated/prisma/client.js";

import { env } from "../../config/env.js";

type CreatePropertyInput = {
  ownerId: string;
  locationId: string;
  propertyTypeId: string;
  title: string;
  description: string;
  bedrooms?: number;
  bathrooms?: number;
  toilets?: number;
  parkingSpaces?: number;
  squareMeters?: number;
  yearBuilt?: number;
  isFurnished?: boolean;
};

type UpdatePropertyInput = {
  title?: string;
  description?: string;
  locationId?: string;
  propertyTypeId?: string;
  bedrooms?: number;
  bathrooms?: number;
  toilets?: number;
  parkingSpaces?: number;
  squareMeters?: number | null;
  yearBuilt?: number;
  isFurnished?: boolean;
};


type AddPropertyOwnerInput = {
  name: string;
  email?: string;
};

export async function getPropertyTypes() {
  return prisma.propertyType.findMany({
    select: {
      id: true,
      name: true,
      category: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: [
      {
        category: {
          name: "asc",
        },
      },
      {
        name: "asc",
      },
    ],
  });
}


export async function createProperty(data: CreatePropertyInput) {
  const slug = generateSlug(data.title);

  return prisma.property.create({
    data: {
      ownerId: data.ownerId,
      locationId: data.locationId,
      propertyTypeId: data.propertyTypeId,
      title: data.title,
      slug,
      description: data.description,
      bedrooms: data.bedrooms,
      bathrooms: data.bathrooms,
      toilets: data.toilets,
      parkingSpaces: data.parkingSpaces,
      squareMeters: data.squareMeters,
      yearBuilt: data.yearBuilt,
      isFurnished: data.isFurnished ?? false,
    },
  });
}

export async function updateProperty(
  propertyId: string,
  data: UpdatePropertyInput,
) {
  const property = await prisma.property.findUnique({
    where: {
      id: propertyId,
    },
  });

  if (!property) {
    throw new AppError("Property not found", 404);
  }

  if (property.deletedAt) {
    throw new AppError("This property has been deleted", 404);
  }

  if (data.locationId) {
    const location = await prisma.location.findUnique({
      where: {
        id: data.locationId,
      },
      select: {
        id: true,
      },
    });

    if (!location) {
      throw new AppError("Location not found", 404);
    }
  }

  if (data.propertyTypeId) {
    const propertyType = await prisma.propertyType.findUnique({
      where: {
        id: data.propertyTypeId,
      },
      select: {
        id: true,
      },
    });

    if (!propertyType) {
      throw new AppError("Property type not found", 404);
    }
  }

  const updatedData = {
    ...data,
    ...(data.title !== undefined && {
      slug: generateSlug(data.title),
    }),
  };

  return prisma.property.update({
    where: {
      id: propertyId,
    },
    data: updatedData,
  });
}

export async function updatePropertyAvailability(
  propertyId: string,
  isAvailable: boolean,
) {
  const property = await prisma.property.findUnique({
    where: {
      id: propertyId,
    },
  });

  if (!property) {
    throw new AppError("Property not found", 404);
  }

  if (property.deletedAt) {
    throw new AppError("This property has been deleted", 400);
  }

  const updatedProperty = await prisma.property.update({
    where: {
      id: propertyId,
    },

    data: {
      isAvailable,
    },
  });

  return updatedProperty;
}

export async function assignAmenityToProperty(
  propertyId: string,
  amenityId: string,
) {
  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    select: { id: true, deletedAt: true },
  });

  if (!property) {
    throw new AppError("Property not found", 404);
  }

  if (property.deletedAt) {
    throw new AppError("This property has been deleted", 400);
  }

  const amenity = await prisma.amenity.findUnique({
    where: { id: amenityId },
    select: { id: true, deletedAt: true },
  });

  if (!amenity) {
    throw new AppError("Amenity not found", 404);
  }

  if (amenity.deletedAt) {
    throw new AppError("This amenity has been deleted", 400);
  }

  const existingAssignment = await prisma.propertyAmenity.findUnique({
    where: {
      propertyId_amenityId: {
        propertyId,
        amenityId,
      },
    },
  });

  if (existingAssignment) {
    throw new AppError("Amenity is already assigned to this property", 409);
  }

  try {
    return await prisma.propertyAmenity.create({
      data: { propertyId, amenityId },
      include: { amenity: true },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError("Amenity is already assigned to this property", 409);
    }

    throw error;
  }
}

export async function getPropertyAmenities(propertyId: string) {
  const property = await prisma.property.findUnique({
    where: {
      id: propertyId,
    },
    select: {
      id: true,
      deletedAt: true,
    },
  });

  if (!property) {
    throw new AppError("Property not found", 404);
  }

  if (property.deletedAt) {
    throw new AppError("This property has been deleted", 400);
  }

  return prisma.propertyAmenity.findMany({
    where: {
      propertyId,
      amenity: {
        deletedAt: null,
      },
    },
    include: {
      amenity: true,
    },
    orderBy: {
      amenity: {
        name: "asc",
      },
    },
  });
}

export async function removeAmenityFromProperty(
  propertyId: string,
  amenityId: string,
) {
  const property = await prisma.property.findUnique({
    where: {
      id: propertyId,
    },
    select: {
      id: true,
      deletedAt: true,
    },
  });

  if (!property) {
    throw new AppError("Property not found", 404);
  }

  if (property.deletedAt) {
    throw new AppError("This property has been deleted", 400);
  }

  const assignment = await prisma.propertyAmenity.findUnique({
    where: {
      propertyId_amenityId: {
        propertyId,
        amenityId,
      },
    },
  });

  if (!assignment) {
    throw new AppError("This amenity is not assigned to this property", 404);
  }

  await prisma.propertyAmenity.delete({
    where: {
      propertyId_amenityId: {
        propertyId,
        amenityId,
      },
    },
  });
}

export async function softDeleteProperty(propertyId: string) {
  return prisma.$transaction(async (tx) => {
    const deletedAt = new Date();

    const permanentDeletionAt = new Date(
      deletedAt.getTime() +
        env.propertyRetentionDays * 24 * 60 * 60 * 1000,
    );

    const propertyUpdate = await tx.property.updateMany({
      where: {
        id: propertyId,
        deletedAt: null,
      },
      data: {
        deletedAt,
        permanentDeletionAt,
      },
    });

    if (propertyUpdate.count === 0) {
      const property = await tx.property.findUnique({
        where: { id: propertyId },
        select: {
          id: true,
          deletedAt: true,
        },
      });

      if (!property) {
        throw new AppError("Property not found", 404);
      }

      throw new AppError("This property has already been deleted", 409);
    }

    await tx.listing.updateMany({
      where: {
        propertyId,
        deletedAt: null,
      },
      data: {
        deletedAt,
      },
    });

    return tx.property.findUnique({
      where: { id: propertyId },
    });
  });
}

export async function getRecentlyDeletedProperties(
  ownerId: string,
  page: number,
  limit: number,
) {
  const skip = (page - 1) * limit;

  const [properties, total] = await prisma.$transaction([
    prisma.property.findMany({
      where: {
        ownerId,
        deletedAt: {
          not: null,
        },
      },
      include: {
        location: true,
        propertyType: true,
      },
      orderBy: {
        deletedAt: "desc",
      },
      skip,
      take: limit,
    }),

    prisma.property.count({
      where: {
        ownerId,
        deletedAt: {
          not: null,
        },
      },
    }),
  ]);

  const now = Date.now();

  const recentlyDeletedProperties = properties.map((property) => {
    const permanentDeletionAt = property.permanentDeletionAt;

    if (!permanentDeletionAt) {
      throw new AppError(
        "Property deletion deadline is missing",
        500,
      );
    }

    const millisecondsRemaining =
      permanentDeletionAt.getTime() - now;

    const daysRemaining = Math.max(
      0,
      Math.ceil(millisecondsRemaining / (24 * 60 * 60 * 1000)),
    );

    return {
      ...property,
      daysRemaining,
      isExpired: millisecondsRemaining <= 0,
    };
  });

  return {
    properties: recentlyDeletedProperties,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}


export async function restoreProperty(propertyId: string) {
  return prisma.$transaction(async (tx) => {
    const property = await tx.property.findUnique({
      where: {
        id: propertyId,
      },
      select: {
        id: true,
        deletedAt: true,
        permanentDeletionAt: true,
      },
    });

    if (!property) {
      throw new AppError("Property not found", 404);
    }

    if (!property.deletedAt) {
      throw new AppError("This property is not deleted", 409);
    }

    if (!property.permanentDeletionAt) {
      throw new AppError(
        "Property deletion deadline is missing",
        500,
      );
    }

    if (Date.now() >= property.permanentDeletionAt.getTime()) {
      throw new AppError(
        "The restoration period has expired. This property can no longer be restored.",
        410,
      );
    }

    const restored = await tx.property.updateMany({
      where: {
        id: propertyId,
        deletedAt: property.deletedAt,
        permanentDeletionAt: property.permanentDeletionAt,
      },
      data: {
        deletedAt: null,
        permanentDeletionAt: null,
      },
    });

    if (restored.count === 0) {
      throw new AppError(
        "The property could not be restored. Please try again.",
        409,
      );
    }

    return tx.property.findUnique({
      where: {
        id: propertyId,
      },
    });
  });
}


export async function addPropertyOwner(
  propertyId: string,
  data: AddPropertyOwnerInput,
) {
  try {
    return await prisma.$transaction(async (tx) => {
      const property = await tx.property.findUnique({
        where: { id: propertyId },
        select: {
          id: true,
          deletedAt: true,
        },
      });

      if (!property) {
        throw new AppError("Property not found", 404);
      }

      if (property.deletedAt) {
        throw new AppError("This property has been deleted", 400);
      }

      const propertyOwner = await tx.propertyOwner.create({
        data: {
          name: data.name,
          email: data.email,
        },
      });

      return tx.propertyOwnership.create({
        data: {
          propertyId,
          propertyOwnerId: propertyOwner.id,
        },
        include: {
          propertyOwner: {
            select: {
              id: true,
              name: true,
              email: true,
              userId: true,
            },
          },
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        "This owner is already associated with the property",
        409,
      );
    }

    throw error;
  }
}

export async function getPropertyOwners(propertyId: string) {
  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    select: {
      id: true,
      deletedAt: true,
    },
  });

  if (!property) {
    throw new AppError("Property not found", 404);
  }

  if (property.deletedAt) {
    throw new AppError("This property has been deleted", 404);
  }

  return prisma.propertyOwnership.findMany({
    where: {
      propertyId,
    },
    select: {
      id: true,
      createdAt: true,
      propertyOwner: {
        select: {
          id: true,
          name: true,
          email: true,
          userId: true,
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  });
}