import { useNavigate } from "@tanstack/react-router";

import { Button } from "../ui/button";
import { useListings } from "../../features/properties/hooks/use-listings";
import { PropertyCard } from "../PropertyCard/property-card";

export function FeaturedProperties() {
  const navigate = useNavigate();

  const { data, isPending, isError, refetch } = useListings({
    page: 1,
    limit: 4,
  });

  return (
    <section className="bg-gray-50 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-mint">
            Curated Listings
          </p>

          <div className="mt-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-extrabold text-brand-primary sm:text-3xl">
                Find your next place.
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Explore properties selected to help you find the right fit
                across Ghana.
              </p>
            </div>
          </div>
        </div>

        {/* Loading state */}
        {isPending && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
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
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {data.listings.map((listing) => (
              <PropertyCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}

        {/* Empty State */}
        {data && data.listings.length === 0 && (
          <div className="rounded-2xl border border-gray-100 bg-white px-6 py-12 text-center">
            <h3 className="font-bold text-brand-primary">
              No properties available yet
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              New properties will appear here as they become available.
            </p>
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
