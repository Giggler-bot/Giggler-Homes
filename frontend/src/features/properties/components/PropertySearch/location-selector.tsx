
import { useState } from "react";
import {
  MapPin,
  ChevronDown,
  LoaderCircle,
  Search,
  X,
} from "lucide-react";

import {
  useRegions,
  useSearchLocations,
} from "../../hooks/use-locations";

import type { Location } from "../../api/location.api";

interface LocationSelectorProps {
  onChange: (locationId: string | undefined) => void;
}

export function LocationSelector({ onChange }: LocationSelectorProps) {
  const [regionId, setRegionId] = useState("");
  const [selectedArea, setSelectedArea] = useState<Location | null>(null);
  const [areaQuery, setAreaQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  // Fetch Ghana regions
  const {
    data: regions = [],
    isLoading: isLoadingRegions,
    isError: isRegionsError,
  } = useRegions();

  const selectedRegion = regions.find(
    (region) => region.id === regionId,
  );

  // Search areas within the selected region
  const {
    data: areaResults = [],
    isFetching: isSearchingAreas,
    isError: isAreaSearchError,
  } = useSearchLocations(
    {
      q: areaQuery.trim(),
      region: selectedRegion?.region,
      level: "AREA",
      limit: 10,
    },
    isOpen && Boolean(selectedRegion),
  );

  const locationLabel = selectedArea
    ? `${selectedArea.area}, ${selectedRegion?.region.replaceAll("_", " ")}`
    : selectedRegion
      ? selectedRegion.region.replaceAll("_", " ")
      : "";

  function handleRegionChange(value: string) {
    setRegionId(value);
    setSelectedArea(null);
    setAreaQuery("");

    // Selecting only a region is valid.
    onChange(value || undefined);
  }

  function handleAreaSelect(area: Location) {
    setSelectedArea(area);
    setAreaQuery(area.area ?? "");
    onChange(area.id);
  }

  function handleClearArea() {
    setSelectedArea(null);
    setAreaQuery("");
    onChange(regionId || undefined);
  }

  return (
    <div className="relative flex flex-col gap-2">
      <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-brand-primary">
        <MapPin size={18} className="text-brand-secondary" />
        Location
      </label>

      {/* Location trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-expanded={isOpen}
        aria-controls="location-dropdown"
        className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-left text-sm text-brand-primary outline-none transition-colors hover:border-brand-mint focus:border-brand-mint focus:ring-2 focus:ring-brand-mint/20"
      >
        <span className="truncate">
          {isLoadingRegions
            ? "Loading locations..."
            : locationLabel || "Select location"}
        </span>

        {isLoadingRegions ? (
          <LoaderCircle
            size={18}
            className="shrink-0 animate-spin text-gray-400"
          />
        ) : (
          <ChevronDown
            size={18}
            className={`shrink-0 text-gray-400 transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        )}
      </button>

      {/* Expanded location selector */}
      {isOpen && (
        <div
          id="location-dropdown"
          className="absolute left-0 top-full z-50 mt-2 w-full min-w-64 space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-xl"
        >
          {/* Region */}
          <div className="space-y-2">
            <label
              htmlFor="location-region"
              className="text-xs font-semibold uppercase tracking-wide text-gray-500"
            >
              Region
            </label>

            <select
              id="location-region"
              value={regionId}
              onChange={(event) => handleRegionChange(event.target.value)}
              disabled={isLoadingRegions || isRegionsError}
              className="min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none focus:border-brand-mint focus:ring-2 focus:ring-brand-mint/20 disabled:bg-gray-50"
            >
              <option value="">Select region</option>

              {regions.map((region) => (
                <option key={region.id} value={region.id}>
                  {region.region.replaceAll("_", " ")}
                </option>
              ))}
            </select>

            {isRegionsError && (
              <p className="text-xs text-red-500">
                Unable to load regions. Please try again.
              </p>
            )}
          </div>

          {/* Area search */}
          <div className="space-y-2">
            <label
              htmlFor="location-area"
              className="text-xs font-semibold uppercase tracking-wide text-gray-500"
            >
              Area / Community
            </label>

            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                id="location-area"
                type="text"
                value={areaQuery}
                onChange={(event) => {
                  setAreaQuery(event.target.value);
                  setSelectedArea(null);

                  // Changing the query clears the previously selected area.
                  onChange(regionId || undefined);
                }}
                disabled={!regionId}
                placeholder={
                  !regionId
                    ? "Select a region first"
                    : "Search area, e.g. Cantonments"
                }
                className="min-h-11 w-full rounded-lg border border-gray-200 bg-white py-2 pl-10 pr-10 text-sm text-gray-700 outline-none placeholder:text-gray-400 focus:border-brand-mint focus:ring-2 focus:ring-brand-mint/20 disabled:bg-gray-50"
              />

              {areaQuery && (
                <button
                  type="button"
                  onClick={handleClearArea}
                  aria-label="Clear area search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Area search results */}
            {regionId && areaQuery.trim().length >= 2 && (
              <div className="max-h-48 overflow-y-auto rounded-lg border border-gray-100">
                {isSearchingAreas ? (
                  <div className="flex items-center gap-2 p-3 text-sm text-gray-500">
                    <LoaderCircle size={16} className="animate-spin" />
                    Searching areas...
                  </div>
                ) : isAreaSearchError ? (
                  <p className="p-3 text-sm text-red-500">
                    Unable to search areas. Please try again.
                  </p>
                ) : areaResults.length > 0 ? (
                  areaResults.map((area) => (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => handleAreaSelect(area)}
                      className={`block w-full px-3 py-3 text-left text-sm transition-colors hover:bg-gray-50 ${
                        selectedArea?.id === area.id
                          ? "bg-brand-mint/10 text-brand-primary"
                          : "text-gray-700"
                      }`}
                    >
                      {area.area}
                    </button>
                  ))
                ) : (
                  <p className="p-3 text-sm text-gray-500">
                    No matching areas found in this region.
                  </p>
                )}
              </div>
            )}

            {regionId && areaQuery.trim().length < 2 && (
              <p className="text-xs text-gray-400">
                Select a region, then enter at least 2 characters to search.
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between border-t border-gray-100 pt-3">
            <button
              type="button"
              onClick={() => {
                handleClearArea();
              }}
              className="text-sm font-medium text-gray-500 hover:text-brand-primary"
            >
              Clear area
            </button>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-lg bg-brand-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-secondary"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
