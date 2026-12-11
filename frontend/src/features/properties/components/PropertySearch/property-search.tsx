import { useState } from "react";
import { Search, Home, KeyRound } from "lucide-react";

import { LocationSelector } from "./location-selector";

type ListingType = "SALE" | "RENT";

export function PropertySearch() {
  const [listingType, setListingType] = useState<ListingType>("SALE");
  const [locationId, setLocationId] = useState<string>();

  return (
    <section className="relative z-20 mx-auto -mt-10 w-full max-w-7xl px-4 sm:-mt-14 sm:px-6 lg:-mt-16 lg:px-8">
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl shadow-brand-primary/10 sm:rounded-3xl">
        {/* Search tabs */}
        <div className="flex border-b border-gray-100 bg-gray-50/70 px-4 pt-3 sm:px-7">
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

        {/* Search content */}
        <div className="p-5 sm:p-7">
          <div className="mb-6">
            <h2 className="text-xl font-extrabold text-brand-primary sm:text-2xl">
              Find your perfect property
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Explore properties across Ghana and find a place to call yours.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {/* Location */}
            <div className="lg:col-span-2">
              <LocationSelector onChange={setLocationId} />
            </div>

            {/* Remaining filters will be added in the next stage */}
            <div className="flex items-end">
              <button
                type="button"
                disabled={!locationId}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-mint px-6 py-3 text-sm font-extrabold text-brand-primary shadow-lg shadow-brand-mint/20 transition-all hover:-translate-y-0.5 hover:bg-[#00c99a] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Search size={18} />
                Search Properties
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
