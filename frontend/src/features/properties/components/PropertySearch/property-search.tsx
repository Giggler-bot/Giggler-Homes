import { useState } from "react";
import { Search, Home, KeyRound } from "lucide-react";

import { LocationSelector } from "./location-selector";
import { usePropertyTypes } from "../../hooks/use-property-types";

import { useListings } from "../../hooks/use-listings";
import type { GetListingsParams } from "../../api/listings.api";

import { useNavigate } from "@tanstack/react-router";

type ListingType = "SALE" | "RENT";

const budgetOptions = [
  { label: "Any Budget", min: "", max: "" },
  { label: "Under GH₵500K", min: "0", max: "500000" },
  { label: "GH₵500K - 1M", min: "500000", max: "1000000" },
  { label: "GH₵1M - 3M", min: "1000000", max: "3000000" },
  { label: "GH₵3M - 6.5M", min: "3000000", max: "6500000" },
  { label: "GH₵6.5M+", min: "6500000", max: "" },
];

export function PropertySearch() {
  const navigate = useNavigate();

  const [listingType, setListingType] = useState<ListingType>("SALE");
  const [locationId, setLocationId] = useState<string>();
  const [propertyTypeId, setPropertyTypeId] = useState<string>();
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [bedrooms, setBedrooms] = useState("");

  const { data: propertyTypes, isPending, isError } = usePropertyTypes();

  const categories = [
    ...new Set(propertyTypes?.map((type) => type.category.name) ?? []),
  ];

  const [searchParams, setSearchParams] = useState<GetListingsParams | null>(
    null,
  );

  const {
    data: searchResults,
    isFetching,
    isError: isSearchError,
  } = useListings(searchParams ?? {}, Boolean(searchParams));

  const selectedBudget =
    budgetOptions.find(
      (option) => option.min === minPrice && option.max === maxPrice,
    )?.label ?? "Any Budget";

  function handleBudgetChange(value: string) {
    const selected = budgetOptions.find((option) => option.label === value);

    if (!selected) return;

    setMinPrice(selected.min);
    setMaxPrice(selected.max);
  }

  function handleSearch() {
    const params = {
      page: 1,
      limit: 20,
      listingType,
      ...(locationId && { locationId }),
      ...(propertyTypeId && { propertyTypeId }),
      ...(minPrice !== "" && { minPrice: Number(minPrice) }),
      ...(maxPrice !== "" && { maxPrice: Number(maxPrice) }),
      ...(bedrooms !== "" && { bedrooms: Number(bedrooms) }),
    };

    navigate({
      to: "/search",
      search: params,
    });
  }

  return (
    <section className="relative z-20 mx-auto -mt-10 w-full max-w-7xl px-4 sm:-mt-14 sm:px-6 lg:-mt-16 lg:px-8">
      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-xl shadow-brand-primary/10 sm:rounded-3xl sm:p-6 lg:p-8">
        {/* Search Header */}
        <div className="mb-5">
          <h2 className="text-xl font-extrabold text-brand-primary sm:text-2xl">
            Find your perfect property
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Explore properties across Ghana and find a place to call yours.
          </p>
        </div>

        <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:gap-5">
          {/* Buy / Rent Tabs */}
          <div className="grid grid-cols-2 rounded-xl bg-gray-100 p-1 sm:flex sm:w-auto sm:gap-2 sm:bg-transparent sm:p-0">
            <button
              type="button"
              onClick={() => setListingType("SALE")}
              className={`inline-flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-bold transition-colors ${
                listingType === "SALE"
                  ? "border-brand-mint text-brand-primary"
                  : "border-transparent text-gray-400 hover:text-brand-primary"
              }`}
            >
              <Home size={17} />
              Buy Property
            </button>

            <button
              type="button"
              onClick={() => setListingType("RENT")}
              className={`inline-flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-bold transition-colors ${
                listingType === "RENT"
                  ? "border-brand-mint text-brand-primary"
                  : "border-transparent text-gray-400 hover:text-brand-primary"
              }`}
            >
              <KeyRound size={17} />
              Rent Home
            </button>
          </div>
        </div>

        {/* Search Filters */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:gap-4">
          {/* Location */}
          <div className="sm:col-span-2 lg:col-span-3">
            <LocationSelector onChange={setLocationId} />
          </div>

          {/* Property Type */}
          <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-3">
            <label
              htmlFor="propertyType"
              className="text-xs font-bold uppercase tracking-wide text-brand-primary"
            >
              Property Type
            </label>

            <select
              id="propertyType"
              value={propertyTypeId ?? ""}
              onChange={(event) =>
                setPropertyTypeId(event.target.value || undefined)
              }
              disabled={isPending || isError}
              className="min-h-12 w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-brand-primary outline-none transition-colors focus:border-brand-mint focus:ring-2 focus:ring-brand-mint/20 disabled:cursor-not-allowed disabled:bg-gray-100"
            >
              <option value="">
                {isPending
                  ? "Loading property types..."
                  : isError
                    ? "Unable to load property types"
                    : "All Property Types"}
              </option>

              {categories.map((category) => (
                <optgroup key={category} label={category}>
                  {propertyTypes
                    ?.filter((type) => type.category.name === category)
                    .map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.name}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>

            {isError && (
              <p className="text-xs text-red-500">
                Could not load property types. Please try again later.
              </p>
            )}
          </div>

          {/* Budget */}
          <div className="flex flex-col gap-2 lg:col-span-2">
            <label
              htmlFor="budget"
              className="text-xs font-bold uppercase tracking-wide text-brand-primary"
            >
              Price Range
            </label>

            <select
              id="budget"
              value={selectedBudget}
              onChange={(event) => handleBudgetChange(event.target.value)}
              className="min-h-12 w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm text-brand-primary outline-none transition-colors focus:border-brand-mint focus:ring-2 focus:ring-brand-mint/20"
            >
              {budgetOptions.map((option) => (
                <option key={option.label} value={option.label}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Bedrooms */}
          <div className="flex flex-col gap-2 lg:col-span-2">
            <label
              htmlFor="bedrooms"
              className="text-xs font-bold uppercase tracking-wide text-brand-primary"
            >
              Bedrooms
            </label>

            <select
              id="bedrooms"
              value={bedrooms}
              onChange={(event) => setBedrooms(event.target.value)}
              className="min-h-12 w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm text-brand-primary outline-none transition-colors focus:border-brand-mint focus:ring-2 focus:ring-brand-mint/20"
            >
              <option value="">Any Bedrooms</option>
              <option value="1">1 Bedroom</option>
              <option value="2">2 Bedrooms</option>
              <option value="3">3 Bedrooms</option>
              <option value="4">4 Bedrooms</option>
              <option value="5">5 Bedrooms</option>
              <option value="6">6+ Bedrooms</option>
            </select>
          </div>

          {/* Search Button */}
          <div className="flex flex-col gap-2 lg:col-span-2">
            {/* Invisible spacer, same height as the other columns' labels */}
            <span
              aria-hidden="true"
              className="hidden text-xs font-bold uppercase tracking-wide lg:block"
            >
              &nbsp;
            </span>
            <button
              type="button"
              onClick={handleSearch}
              disabled={isFetching}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-mint px-5 py-3 text-sm font-extrabold text-brand-primary transition-colors hover:bg-[#00c99a] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Search size={18} />
              {isFetching ? "Searching..." : "Search"}
            </button>
          </div>
        </div>
        {searchParams && (
          <div className="mt-4 text-sm">
            {isFetching && (
              <p className="text-gray-500">Finding properties...</p>
            )}

            {isSearchError && (
              <p className="text-red-500">
                Unable to retrieve properties. Please try again.
              </p>
            )}

            {searchResults && !isFetching && (
              <p className="font-medium text-brand-primary">
                {searchResults.pagination.total} properties found.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
