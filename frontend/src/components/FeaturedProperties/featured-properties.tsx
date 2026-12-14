import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";

import { Button } from "../ui/button";
import { useListings } from "../../features/properties/hooks/use-listings";
import { useRegions } from "../../features/properties/hooks/use-locations";
import { PropertyCard } from "../PropertyCard/property-card";

export function FeaturedProperties() {
  const navigate = useNavigate();

  const [selectedLocationId, setSelectedLocationId] = useState<
    string | undefined
  >();

  const popularLocations = [
    { label: "Greater Accra", region: "GREATER_ACCRA" },
    { label: "Ashanti", region: "ASHANTI" },
    { label: "Volta", region: "VOLTA" },
    { label: "Takoradi", region: "WESTERN" },
  ] as const;

  // Retrieve Ghana's regions
  const {
    data: regions,
    isPending: isRegionsPending,
    isError: isRegionsError,
  } = useRegions();

  // Retrieve listings based on the selected region
  const { data, isPending, isError, isPlaceholderData, refetch } = useListings({
    page: 1,
    limit: 8,
    ...(selectedLocationId ? { locationId: selectedLocationId } : {}),
  });

  return (
    <section className="bg-gray-50 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading + Location Navigation */}
        <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          {/* Section Heading */}
          <div className="shrink-0">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-mint">
              Curated Listings
            </p>

            <div className="mt-2">
              <h2 className="text-2xl font-extrabold text-brand-primary sm:text-3xl">
                Find your next place.
              </h2>

              <p className="mt-2 max-w-xl text-sm text-gray-500">
                Explore properties selected to help you find the right fit
                across Ghana.
              </p>
            </div>
          </div>

          {/* Location Navigation */}
          <div className="flex flex-wrap items-center gap-x-7 gap-y-3 border-b border-gray-200">
            {isRegionsPending && (
              <p className="pb-3 text-sm text-gray-500">Loading locations...</p>
            )}

            {isRegionsError && (
              <p className="pb-3 text-sm text-red-500">
                Unable to load locations. Please try again.
              </p>
            )}

            {regions && (
              <>
                <button
                  type="button"
                  aria-pressed={!selectedLocationId}
                  onClick={() => setSelectedLocationId(undefined)}
                  className={`relative pb-3 text-sm font-semibold transition-colors ${
                    !selectedLocationId
                      ? "text-brand-primary"
                      : "text-gray-500 hover:text-brand-primary"
                  }`}
                >
                  All Metros
                  {!selectedLocationId && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-brand-mint" />
                  )}
                </button>

                {popularLocations.map((location) => {
                  const region = regions.find(
                    (item) => item.region === location.region,
                  );

                  if (!region) return null;

                  const isActive = selectedLocationId === region.id;

                  return (
                    <button
                      key={region.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedLocationId(region.id)}
                      className={`relative pb-3 text-sm font-semibold transition-colors ${
                        isActive
                          ? "text-brand-primary"
                          : "text-gray-500 hover:text-brand-primary"
                      }`}
                    >
                      {location.label}

                      {isActive && (
                        <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-brand-mint" />
                      )}
                    </button>
                  );
                })}
              </>
            )}
          </div>
        </div>

        {/* Loading State */}
        {isPending && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse overflow-hidden rounded-2xl border border-gray-100 bg-white"
              >
                <div className="aspect-4/3 bg-gray-200" />

                <div className="space-y-3 p-4">
                  <div className="h-5 w-2/3 rounded bg-gray-200" />
                  <div className="h-4 w-full rounded bg-gray-200" />
                  <div className="h-10 rounded-xl bg-gray-200" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div className="rounded-2xl border border-red-100 bg-white p-8 text-center">
            <p className="font-semibold text-gray-700">
              We couldn't load properties right now.
            </p>

            <p className="mt-2 text-sm text-gray-500">
              Please check your connection and try again.
            </p>

            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => refetch()}
            >
              Try again
            </Button>
          </div>
        )}

        {/* Property Listings */}
        {data && data.listings.length > 0 && (
          <div
            className={`grid grid-cols-1 gap-5 transition-opacity duration-200 sm:grid-cols-2 lg:grid-cols-4 ${
              isPlaceholderData ? "opacity-60" : "opacity-100"
            }`}
          >
            {data.listings.map((listing) => (
              <PropertyCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}

        {/* Empty State */}
        {data && data.listings.length === 0 && (
          <div className="rounded-2xl border border-gray-100 bg-white px-6 py-12 text-center">
            <h3 className="font-bold text-brand-primary">
              No properties found
              {selectedLocationId ? " in this location" : " yet"}
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Try selecting another location to explore available properties.
            </p>

            {selectedLocationId && (
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => setSelectedLocationId(undefined)}
              >
                View all locations
              </Button>
            )}
          </div>
        )}

        {/* Browse All */}
        {data && data.listings.length > 0 && (
          <div className="mt-9 flex justify-center">
            <Button
              variant="outline"
              size="lg"
              onClick={() =>
                navigate({
                  to: "/search",
                  search: {
                    page: 1,
                    limit: 20,
                    ...(selectedLocationId
                      ? { locationId: selectedLocationId }
                      : {}),
                  },
                })
              }
            >
              Browse all homes
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
