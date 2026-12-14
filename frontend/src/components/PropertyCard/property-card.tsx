import { useState } from "react";
import { MapPin, BedDouble, Bath, Ruler, Heart, CarFront } from "lucide-react";
import { Card, CardContent } from "../ui/card";
import { Badge } from "../ui/badge";
import type { Listing } from "../../features/properties/api/listings.api";
import { useAuthStore } from "../../stores/auth.store";
import {
  useFavoriteStatus,
  useAddFavorite,
  useRemoveFavorite,
} from "../../features/favorites/hooks/use-favorites";

interface PropertyCardProps {
  listing: Listing;
}

function formatRegion(region: string): string {
  return region
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function PropertyCard({ listing }: PropertyCardProps) {
  const { property } = listing;

  const user = useAuthStore((state) => state.user);
  const isAuthenticated = Boolean(user);

  const [favoriteError, setFavoriteError] = useState(false);

  const [currentTime] = useState(() => Date.now());

  const { data: favoriteStatus, isLoading: isStatusLoading } =
    useFavoriteStatus(listing.id, isAuthenticated);

  const addFavorite = useAddFavorite();
  const removeFavorite = useRemoveFavorite();

  const isFavorited = favoriteStatus?.isFavorited ?? false;

  const isUpdating = addFavorite.isPending || removeFavorite.isPending;

  const primaryMedia =
    property.medias.find((media) => media.isPrimary) ??
    property.medias.find((media) => media.type === "IMAGE");

  const location =
  property.location.area ||
  property.location.district ||
  formatRegion(property.location.region);

  const currencyFormatter = new Intl.NumberFormat("en-Us", {
    style: "currency",
    currency: listing.currency,
    maximumFractionDigits: 0,
  });
  const formattedPrice = currencyFormatter.format(Number(listing.price));

  const publishedAtTime = listing.publishedAt
    ? new Date(listing.publishedAt).getTime()
    : NaN;

  const sevenDays = 7 * 24 * 60 * 60 * 1000;

  const isNewListing =
    Number.isFinite(publishedAtTime) &&
    publishedAtTime <= currentTime &&
    currentTime - publishedAtTime <= sevenDays;

  const propertyCategory = property.propertyType.category.name.toLowerCase();

  const specifications = [
    ...(propertyCategory === "residential" || propertyCategory === "hospitality"
      ? [
          { icon: BedDouble, label: "Beds", value: property.bedrooms },
          { icon: Bath, label: "Baths", value: property.bathrooms },
        ]
      : []),

    ...(propertyCategory === "commercial"
      ? [
          {
            icon: CarFront,
            label: "Parking",
            value: property.parkingSpaces,
          },
        ]
      : []),

    {
      icon: Ruler,
      label: "m²",
      value: property.squareMeters,
    },
  ].filter((specification) => specification.value !== null);

  const handleFavoriteClick = async (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault();
    event.stopPropagation();

    if (!isAuthenticated) {
      window.location.assign("/login");
      return;
    }

    if (isUpdating || isStatusLoading) return;

    setFavoriteError(false);

    try {
      if (isFavorited) {
        await removeFavorite.mutateAsync(listing.id);
      } else {
        await addFavorite.mutateAsync(listing.id);
      }
    } catch {
      setFavoriteError(true);
    }
  };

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
        {(listing.isFeatured || isNewListing) && (
          <div className="absolute left-3 top-3">
            {listing.isFeatured ? (
              <Badge variant="success">Featured</Badge>
            ) : (
              <Badge variant="primary">New Listing</Badge>
            )}
          </div>
        )}
      </div>

      {/* Favorite Button */}
      <button
        type="button"
        onClick={handleFavoriteClick}
        disabled={isAuthenticated && (isStatusLoading || isUpdating)}
        aria-label={isFavorited ? "Remove from favorites" : "Add to favorites"}
        aria-pressed={isFavorited}
        title={isFavorited ? "Remove from favorites" : "Add to favorites"}
        className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full 
        bg-white/95 shadow-md transition-all hover:scale-110 hover:bg-white 
        disabled:cursor-not-allowed disabled:opacity-70"
      >
        <Heart
          size={19}
          className={
            isFavorited ? "fill-red-500 text-red-500" : "text-gray-600"
          }
        />
      </button>

      {/* Property Information */}
      <CardContent className="p-4">
        {/* Price */}
        <div className="mb-2 flex flex-wrap items-baseline gap-x-1.5">
          <p className="text-xl font-extrabold tracking-tight text-brand-primary">
            {formattedPrice}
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
          <span className="line-clamp-1">{location}</span>
        </div>

        {/* Property Specifications */}
        {specifications.length > 0 && (
          <div
            className="mt-4 grid gap-2 rounded-xl bg-gray-50 p-3"
            style={{
              gridTemplateColumns: `repeat(${specifications.length}, minmax(0, 1fr))`,
            }}
          >
            {specifications.map((specification) => {
              const Icon = specification.icon;

              return (
                <div
                  key={specification.label}
                  className="flex flex-col items-center gap-1 text-center"
                >
                  <Icon size={17} className="text-brand-primary" />

                  <span className="text-xs text-gray-600">
                    {specification.value?.toLocaleString()}{" "}
                    {specification.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {favoriteError && (
          <p role="alert" className="mt-2 text-xs text-red-600">
            Unable to update favorites. Please try again.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
