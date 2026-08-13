import { useState } from "react";
import { useIntl } from "react-intl";
import { LocationPinMap, type PinnedLocation } from "./LocationPinMap";

export type { PinnedLocation };

export interface FormBuilderPreviewPostalCodeStepProps {
  value?: PinnedLocation | null;
  onValueChange?: (value: PinnedLocation | null) => void;
  searchText?: string;
  onSearchTextChange?: (value: string) => void;
  error?: boolean;
  errorMessage?: string | null;
  /** When false, map teardown (e.g. hidden step). */
  active?: boolean;
}

export function FormBuilderPreviewPostalCodeStep({
  value: controlledValue,
  onValueChange,
  searchText: controlledSearchText,
  onSearchTextChange,
  error = false,
  errorMessage = null,
  active = true,
}: FormBuilderPreviewPostalCodeStepProps = {}) {
  const intl = useIntl();
  const [internalLocation, setInternalLocation] = useState<PinnedLocation | null>(
    null,
  );
  const [internalSearch, setInternalSearch] = useState("");

  const isLocationControlled = controlledValue !== undefined;
  const location = isLocationControlled ? controlledValue : internalLocation;

  const isSearchControlled = controlledSearchText !== undefined;
  const searchText = isSearchControlled ? controlledSearchText : internalSearch;

  const setLocation = (next: PinnedLocation | null) => {
    if (!isLocationControlled) setInternalLocation(next);
    onValueChange?.(next);
  };

  const setSearchText = (next: string) => {
    if (!isSearchControlled) setInternalSearch(next);
    onSearchTextChange?.(next);
  };

  return (
    <div className="w-full min-w-0">
      <div className="w-full min-w-0 rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
        <h2 className="m-0 mb-4 text-base font-semibold text-[#111827]">
          {intl.formatMessage({
            id: "settings.requestsBookings.preview.locationIntroTitle",
          })}
        </h2>
        <LocationPinMap
          active={active}
          value={location}
          onChange={setLocation}
          searchText={searchText}
          onSearchTextChange={setSearchText}
          error={error}
        />
      </div>
      {errorMessage ? (
        <p className="mt-2 text-sm text-red-600">{errorMessage}</p>
      ) : null}
    </div>
  );
}
