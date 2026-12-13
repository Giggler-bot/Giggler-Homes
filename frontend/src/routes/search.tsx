import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { useListings } from "../features/properties/hooks/use-listings";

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

  const {
    data,
    isPending,
    isError,
    error,
    isFetching,
  } = useListings(search);

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-2xl font-bold text-[#190A5A]">
        Property Search Results
      </h1>

      {isPending && <p className="mt-6">Finding properties...</p>}

      {isError && (
        <p className="mt-6 text-red-600">
          {error instanceof Error
            ? error.message
            : "Unable to retrieve properties. Please try again."}
        </p>
      )}

      {data && (
        <>
          <p className="mt-3 text-gray-600">
            {data.pagination.total} properties found
          </p>

          {isFetching && (
            <p className="mt-2 text-sm text-gray-500">
              Updating results...
            </p>
          )}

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
                  <h2 className="font-semibold text-[#190A5A]">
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
        </>
      )}
    </main>
  );
}

export const Route = createFileRoute("/search")({
  validateSearch: searchSchema,
  component: SearchPage,
});
