import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";

import { useListings } from "../features/properties/hooks/use-listings";
import { useSearchableAmenities } from "../features/properties/hooks/use-amenities";

const searchSchema = z
  .object({
    listingType: z
      .enum(["RENT", "SALE", "SHORT_STAY", "LEASE"])
      .optional(),
    locationId: z.string().uuid().optional(),
    propertyTypeId: z.string().uuid().optional(),
    amenityIds: z.array(z.string().uuid()).max(20).optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
    bedrooms: z.coerce.number().int().nonnegative().optional(),
    page: z.coerce.number().int().min(1).catch(1),
    limit: z.coerce.number().int().min(1).max(100).catch(20),
  })
  .refine(
    (params) =>
      params.minPrice === undefined ||
      params.maxPrice === undefined ||
      params.minPrice <= params.maxPrice,
    {
      message: "Minimum price cannot exceed maximum price",
    },
  );

function SearchPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });

  const {
    data,
    isPending,
    isError,
    error,
    isFetching,
  } = useListings(search);

  const {
    data: amenities,
    isPending: isAmenitiesPending,
    isError: isAmenitiesError,
  } = useSearchableAmenities();

  const selectedAmenityIds = search.amenityIds ?? [];

  const amenityCategories = [
    ...new Set(amenities?.map((amenity) => amenity.category ?? "OTHER") ?? []),
  ];

  function toggleAmenity(amenityId: string) {
    navigate({
      search: (previous) => {
        const currentIds = previous.amenityIds ?? [];

        const nextIds = currentIds.includes(amenityId)
          ? currentIds.filter((id) => id !== amenityId)
          : [...currentIds, amenityId];

        return {
          ...previous,
          amenityIds: nextIds.length > 0 ? nextIds : undefined,
          page: 1,
        };
      },
    });
  }

  function clearAmenities() {
    navigate({
      search: (previous) => ({
        ...previous,
        amenityIds: undefined,
        page: 1,
      }),
    });
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-2xl font-bold text-brand-primary">
        Property Search Results
      </h1>

      {/* Advanced Amenity Filters */}
      <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-brand-primary">
              Filter by Amenities
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Select the features you want in your property.
            </p>
          </div>

          {selectedAmenityIds.length > 0 && (
            <button
              type="button"
              onClick={clearAmenities}
              className="shrink-0 text-sm font-semibold text-brand-primary hover:text-emerald-600"
            >
              Clear ({selectedAmenityIds.length})
            </button>
          )}
        </div>

        {isAmenitiesPending && (
          <p className="text-sm text-gray-500">
            Loading amenities...
          </p>
        )}

        {isAmenitiesError && (
          <p className="text-sm text-red-600">
            Unable to load amenities. Please try again later.
          </p>
        )}

        {!isAmenitiesPending &&
          !isAmenitiesError &&
          amenities?.length === 0 && (
            <p className="text-sm text-gray-500">
              No searchable amenities are currently available.
            </p>
          )}

        {amenities && amenities.length > 0 && (
          <div className="space-y-5">
            {amenityCategories.map((category) => (
              <div key={category}>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-500">
                  {category.replaceAll("_", " ")}
                </h3>

                <div className="flex flex-wrap gap-2">
                  {amenities
                    .filter(
                      (amenity) =>
                        (amenity.category ?? "OTHER") === category,
                    )
                    .map((amenity) => {
                      const selected = selectedAmenityIds.includes(
                        amenity.id,
                      );

                      return (
                        <button
                          key={amenity.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggleAmenity(amenity.id)}
                          className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                            selected
                              ? "border-emerald-500 bg-emerald-50 text-brand-primary"
                              : "border-gray-200 bg-white text-gray-600 hover:border-emerald-400 hover:text-brand-primary"
                          }`}
                        >
                          {amenity.name}
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Listing Results */}
      <section className="mt-8">
        {isPending && (
          <p className="mt-6">Finding properties...</p>
        )}

        {isError && (
          <p className="mt-6 text-red-600">
            {error instanceof Error
              ? error.message
              : "Unable to retrieve properties. Please try again."}
          </p>
        )}

        {data && (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="text-gray-600">
                {data.pagination.total} properties found
              </p>

              {isFetching && (
                <p className="text-sm text-gray-500">
                  Updating results...
                </p>
              )}
            </div>

            {data.listings.length === 0 ? (
              <p className="mt-8 text-gray-500">
                No properties match your search criteria.
              </p>
            ) : (
              <div className="mt-6 space-y-4">
                {data.listings.map((listing) => (
                  <div
                    key={listing.id}
                    className="rounded-xl border border-gray-200 p-5"
                  >
                    <h2 className="font-semibold text-brand-primary">
                      {listing.property.title}
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                      {listing.property.location.area ??
                        listing.property.location.district ??
                        listing.property.location.region}
                    </p>

                    <p className="mt-2 font-semibold">
                      GH₵{Number(listing.price).toLocaleString("en-GH")}
                      {listing.rentPeriod
                        ? ` / ${listing.rentPeriod.toLowerCase()}`
                        : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {data.pagination.totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between">
                <button
                  type="button"
                  disabled={search.page <= 1}
                  onClick={() =>
                    navigate({
                      search: (previous) => ({
                        ...previous,
                        page: Math.max(1, previous.page - 1),
                      }),
                    })
                  }
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="text-sm text-gray-600">
                  Page {search.page} of {data.pagination.totalPages}
                </span>

                <button
                  type="button"
                  disabled={search.page >= data.pagination.totalPages}
                  onClick={() =>
                    navigate({
                      search: (previous) => ({
                        ...previous,
                        page: previous.page + 1,
                      }),
                    })
                  }
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}

export const Route = createFileRoute("/search")({
  validateSearch: searchSchema,
  component: SearchPage,
});
