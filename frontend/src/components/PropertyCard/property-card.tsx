import { MapPin, BedDouble, Bath, Ruler } from "lucide-react";

import { Card, CardContent } from "../ui/card";
import { Badge } from "../ui/badge";
import type { Listing } from "../../features/properties/api/listings.api";

interface PropertyCardProps {
  listing: Listing;
}

export function PropertyCard({ listing }: PropertyCardProps) {
  const { property } = listing;

  const primaryMedia =
    property.medias.find((media) => media.isPrimary) ??
    property.medias.find((media) => media.type === "IMAGE");

  const location =
    property.location.area ??
    property.location.district ??
    property.location.region;

    const formattedPrice = Number(listing.price).toLocaleString("en-GH");

   return (
    <Card className="group overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      {/* Property Image */}
      <div className="relative aspect-4/3 overflow-hidden bg-gray-100">
        {primaryMedia ? (
          <img
            src={primaryMedia.url}
            alt={primaryMedia.altText ?? property.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-gray-400">
            No image available
          </div>
        )}

        {/* Listing Badge */}
        <div className="absolute left-3 top-3">
          {listing.isFeatured ? (
            <Badge variant="success">Featured</Badge>
          ) : (
            <Badge variant="primary">New Listing</Badge>
          )}
        </div>
      </div>

      {/* Property Information */}
      <CardContent className="p-4">
        {/* Price */}
        <div className="mb-2">
          <p className="text-xl font-extrabold tracking-tight text-brand-primary">
            GH₵ {formattedPrice}
          </p>

          {listing.rentPeriod && (
            <span className="text-xs font-medium text-gray-500">
              / {listing.rentPeriod.toLowerCase()}
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="line-clamp-1 text-base font-bold text-brand-primary">
          {property.title}
        </h3>

        {/* Location */}
        <div className="mt-2 flex items-center gap-1.5 text-sm text-gray-500">
          <MapPin size={15} className="shrink-0 text-emerald-600" />
          <span className="line-clamp-1">
            {location}
          </span>
        </div>

        {/* Property Specifications */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-gray-50 p-3">
          <div className="flex flex-col items-center gap-1 text-center">
            <BedDouble size={17} className="text-brand-primary" />
            <span className="text-xs text-gray-600">
              {property.bedrooms ?? "—"} Beds
            </span>
          </div>

          <div className="flex flex-col items-center gap-1 text-center">
            <Bath size={17} className="text-brand-primary" />
            <span className="text-xs text-gray-600">
              {property.bathrooms ?? "—"} Baths
            </span>
          </div>

          <div className="flex flex-col items-center gap-1 text-center">
            <Ruler size={17} className="text-brand-primary" />
            <span className="text-xs text-gray-600">
              {property.squareMeters
                ? `${property.squareMeters.toLocaleString()} m²`
                : "—"}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
