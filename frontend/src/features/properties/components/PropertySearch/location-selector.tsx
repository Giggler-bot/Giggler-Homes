import { useState } from "react";
import { MapPin, ChevronDown, LoaderCircle } from "lucide-react";

import { useRegions, useLocationChildren } from "../../hooks/use-locations";

import type { Location } from "../../api/location.api";

interface LocationSelectorProps {
  onChange: (locationId: string | undefined) => void;
}

export function LocationSelector({ onChange }: LocationSelectorProps) {
  const [regionId, setRegionId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [areaId, setAreaId] = useState("");

  // Fetch all Ghana regions
  const {
    data: regions = [],
    isLoading: isLoadingRegions,
    isError: isRegionsError,
  } = useRegions();

  // Fetch districts under the selected region
  const {
    data: districtResponse,
    isLoading: isLoadingDistricts,
    isError: isDistrictsError,
  } = useLocationChildren(regionId);

  // Fetch areas under the selected district
  const {
    data: areaResponse,
    isLoading: isLoadingAreas,
    isError: isAreasError,
  } = useLocationChildren(districtId);

  const districts = districtResponse?.children ?? [];
  const areas = areaResponse?.children ?? [];

  function handleRegionChange(value: string) {
    setRegionId(value);
    setDistrictId("");
    setAreaId("");

    onChange(value || undefined);
  }

  function handleDistrictChange(value: string) {
    setDistrictId(value);
    setAreaId("");

    onChange(value || regionId || undefined);
  }

  function handleAreaChange(value: string) {
    setAreaId(value);

    onChange(value || districtId || regionId || undefined);
  }

  function getLocationLabel(location: Location) {
    return location.level === "DISTRICT" ? location.district : location.area;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <MapPin className="h-5 w-5 text-brand-secondary" />
        <span className="text-sm font-bold text-brand-primary">Location</span>
      </div>

      {/* Region */}
      <div className="relative">
        <select
          value={regionId}
          onChange={(event) => handleRegionChange(event.target.value)}
          disabled={isLoadingRegions || isRegionsError}
          className="w-full appearance-none rounded-xl border border-gray-200 bg-white px-4 py-3 pr-10 text-sm text-gray-700 outline-none transition focus:border-brand-mint focus:ring-2 focus:ring-brand-mint/20 disabled:cursor-not-allowed disabled:bg-gray-50"
        >
          <option value="">
            {isLoadingRegions ? "Loading regions..." : "Select region"}
          </option>

          {regions.map((region) => (
            <option key={region.id} value={region.id}>
              {region.region.replaceAll("_", " ")}
            </option>
          ))}
        </select>

        {isLoadingRegions ? (
          <LoaderCircle className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-gray-400" />
        ) : (
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        )}
      </div>

      {isRegionsError && (
        <p className="text-xs text-red-500">
          Unable to load regions. Please try again.
        </p>
      )}

      {/* District */}
      <div className="relative">
        <select
          value={districtId}
          onChange={(event) => handleDistrictChange(event.target.value)}
          disabled={!regionId || isLoadingDistricts}
          className="w-full appearance-none rounded-xl border border-gray-200 bg-white px-4 py-3 pr-10 text-sm text-gray-700 outline-none transition focus:border-brand-mint focus:ring-2 focus:ring-brand-mint/20 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400"
        >
          <option value="">
            {!regionId
              ? "Select a region first"
              : isLoadingDistricts
                ? "Loading districts..."
                : "Select district"}
          </option>

          {districts.map((district) => (
            <option key={district.id} value={district.id}>
              {getLocationLabel(district)}
            </option>
          ))}
        </select>

        {isLoadingDistricts ? (
          <LoaderCircle className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-gray-400" />
        ) : (
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        )}
      </div>

      {isDistrictsError && (
        <p className="text-xs text-red-500">
          Unable to load districts. Please try again.
        </p>
      )}

      {/* Area */}
      <div className="relative">
        <select
          value={areaId}
          onChange={(event) => handleAreaChange(event.target.value)}
          disabled={!districtId || isLoadingAreas || areas.length === 0}
          className="w-full appearance-none rounded-xl border border-gray-200 bg-white px-4 py-3 pr-10 text-sm text-gray-700 outline-none transition focus:border-brand-mint focus:ring-2 focus:ring-brand-mint/20 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400"
        >
          <option value="">
            {!districtId
              ? "Select a district first"
              : isLoadingAreas
                ? "Loading areas..."
                : areas.length === 0
                  ? "No areas available"
                  : "Select area (optional)"}
          </option>

          {areas.map((area) => (
            <option key={area.id} value={area.id}>
              {getLocationLabel(area)}
            </option>
          ))}
        </select>

        {isLoadingAreas ? (
          <LoaderCircle className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-gray-400" />
        ) : (
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        )}
      </div>

      {isAreasError && (
        <p className="text-xs text-red-500">
          Unable to load areas. Please try again.
        </p>
      )}
    </div>
  );
}
