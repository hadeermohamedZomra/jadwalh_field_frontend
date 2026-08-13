import { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { FiMapPin, FiNavigation, FiX } from "react-icons/fi";
import { loadGoogleMaps } from "@/lib/load-google-maps";

const DEFAULT_MAP_CENTER = { lat: 30.0444, lng: 31.2357 };

const MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY as string | undefined;

export interface PinnedLocation {
  lat: number;
  lng: number;
  address?: string;
}

export interface LocationPinMapProps {
  active?: boolean;
  value: PinnedLocation | null;
  onChange: (value: PinnedLocation | null) => void;
  searchText: string;
  onSearchTextChange: (value: string) => void;
  error?: boolean;
}

export function LocationPinMap({
  active = true,
  value,
  onChange,
  searchText,
  onSearchTextChange,
  error = false,
}: LocationPinMapProps) {
  const intl = useIntl();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [loadError, setLoadError] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [locating, setLocating] = useState(false);

  const pinCenter = value ?? DEFAULT_MAP_CENTER;
  const hasPin = value != null;

  useEffect(() => {
    if (!active) {
      setMapReady(false);
      return;
    }

    if (!MAPS_API_KEY?.trim()) {
      setLoadError(
        intl.formatMessage({
          id: "settings.requestsBookings.mapMissingApiKey",
        }),
      );
      return;
    }

    let cancelled = false;

    const init = async () => {
      try {
        const google = await loadGoogleMaps(MAPS_API_KEY.trim());
        if (cancelled || !mapContainerRef.current || !searchInputRef.current) {
          return;
        }

        setLoadError(null);

        const map = new google.maps.Map(mapContainerRef.current, {
          center: pinCenter,
          zoom: hasPin ? 14 : 10,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });
        mapRef.current = map;

        const marker = new google.maps.Marker({
          map: hasPin ? map : undefined,
          position: hasPin ? pinCenter : undefined,
          draggable: true,
          visible: hasPin,
        });
        markerRef.current = marker;

        const autocomplete = new google.maps.places.Autocomplete(
          searchInputRef.current,
          { fields: ["geometry", "formatted_address", "name"] },
        );
        autocompleteRef.current = autocomplete;

        autocomplete.addListener("place_changed", () => {
          const place = autocomplete.getPlace();
          const location = place.geometry?.location;
          if (!location) return;
          const next: PinnedLocation = {
            lat: location.lat(),
            lng: location.lng(),
            address:
              place.formatted_address ??
              place.name ??
              searchInputRef.current?.value ??
              undefined,
          };
          onChangeRef.current(next);
          const label = next.address ?? searchInputRef.current?.value ?? "";
          if (label) onSearchTextChange(label);
          map.panTo(next);
          map.setZoom(14);
          marker.setMap(map);
          marker.setVisible(true);
          marker.setPosition(next);
        });

        marker.addListener("dragend", () => {
          const pos = marker.getPosition();
          if (!pos) return;
          onChangeRef.current({
            lat: pos.lat(),
            lng: pos.lng(),
            address: searchInputRef.current?.value?.trim() || value?.address,
          });
        });

        map.addListener("click", (event: google.maps.MapMouseEvent) => {
          const latLng = event.latLng;
          if (!latLng) return;
          const next: PinnedLocation = {
            lat: latLng.lat(),
            lng: latLng.lng(),
            address: searchInputRef.current?.value?.trim() || value?.address,
          };
          onChangeRef.current(next);
          marker.setMap(map);
          marker.setVisible(true);
          marker.setPosition(next);
        });

        google.maps.event.trigger(map, "resize");
        if (hasPin) map.setCenter(pinCenter);
        setMapReady(true);
      } catch {
        if (!cancelled) {
          setLoadError(
            intl.formatMessage({
              id: "settings.requestsBookings.mapLoadError",
            }),
          );
        }
      }
    };

    void init();

    return () => {
      cancelled = true;
      autocompleteRef.current = null;
      markerRef.current?.setMap(null);
      markerRef.current = null;
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, intl]);

  useEffect(() => {
    if (!mapReady || !markerRef.current || !mapRef.current) return;
    if (value) {
      markerRef.current.setMap(mapRef.current);
      markerRef.current.setVisible(true);
      markerRef.current.setPosition(value);
      mapRef.current.panTo(value);
    }
  }, [value?.lat, value?.lng, mapReady]);

  useEffect(() => {
    if (!active || !mapReady || !mapRef.current) return;
    const id = window.requestAnimationFrame(() => {
      google.maps.event.trigger(mapRef.current!, "resize");
      if (value) mapRef.current?.setCenter(value);
    });
    return () => window.cancelAnimationFrame(id);
  }, [active, mapReady, value]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const next: PinnedLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        onChange(next);
        if (mapRef.current && markerRef.current) {
          mapRef.current.panTo(next);
          mapRef.current.setZoom(14);
          markerRef.current.setMap(mapRef.current);
          markerRef.current.setVisible(true);
          markerRef.current.setPosition(next);
        }
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <FiMapPin
          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-[#9CA3AF]"
          aria-hidden
        />
        <input
          ref={searchInputRef}
          type="text"
          value={searchText}
          onChange={(e) => onSearchTextChange(e.target.value)}
          placeholder={intl.formatMessage({
            id: "settings.requestsBookings.searchLocationPlaceholder",
          })}
          className={`h-[38px] w-full rounded-lg border bg-[#F9FAFB] py-2 pe-9 ps-9 text-sm text-[#111827] shadow-sm outline-none ${
            error
              ? "border-[#F87171] focus:border-[#F87171]"
              : "border-[#D1D5DB] focus:border-[#060606]"
          }`}
          autoComplete="off"
        />
        {searchText ? (
          <button
            type="button"
            onClick={() => onSearchTextChange("")}
            className="absolute end-2 top-1/2 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-[#6B7280] hover:bg-[#F3F4F6]"
            aria-label={intl.formatMessage({
              id: "settings.requestsBookings.clearSearch",
            })}
          >
            <FiX size={16} />
          </button>
        ) : null}
      </div>

      <div className="relative h-[280px] overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#F3F4F6]">
        <div ref={mapContainerRef} className="absolute inset-0 size-full" />
        {loadError ? (
          <div className="absolute inset-0 flex items-center justify-center bg-[#F9FAFB]/95 p-4 text-center text-sm text-[#6B7280]">
            {loadError}
          </div>
        ) : null}
        {!mapReady && !loadError ? (
          <div className="absolute inset-0 flex items-center justify-center bg-[#F9FAFB]/80 text-sm text-[#9CA3AF]">
            {intl.formatMessage({
              id: "settings.requestsBookings.mapLoading",
            })}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-xs text-[#6B7280]">
          {intl.formatMessage({
            id: "settings.requestsBookings.preview.locationPinHint",
          })}
        </p>
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating || !!loadError}
          className="inline-flex h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm font-medium text-[#374151] shadow-sm hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FiNavigation size={14} aria-hidden />
          {locating
            ? intl.formatMessage({ id: "loading" })
            : intl.formatMessage({
                id: "settings.requestsBookings.preview.useCurrentLocation",
              })}
        </button>
      </div>
    </div>
  );
}
