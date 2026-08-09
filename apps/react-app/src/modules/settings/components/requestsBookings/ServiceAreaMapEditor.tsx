import { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { FiMapPin, FiX } from "react-icons/fi";
import { loadGoogleMaps } from "@/lib/load-google-maps";

const DEFAULT_CENTER = { lat: 30.0444, lng: 31.2357 };
const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

export interface ServiceAreaCenter {
  lat: number;
  lng: number;
}

export interface ServiceAreaMapEditorProps {
  active: boolean;
  searchText: string;
  onSearchTextChange: (value: string) => void;
  center: ServiceAreaCenter;
  onCenterChange: (center: ServiceAreaCenter) => void;
  radiusKm: number;
  onRadiusKmChange: (km: number) => void;
  onReset: () => void;
}

export function ServiceAreaMapEditor({
  active,
  searchText,
  onSearchTextChange,
  center,
  onCenterChange,
  radiusKm,
  onRadiusKmChange,
  onReset,
}: ServiceAreaMapEditorProps) {
  const intl = useIntl();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const circleRef = useRef<google.maps.Circle | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);

  const [loadError, setLoadError] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);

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
          center,
          zoom: 10,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });
        mapRef.current = map;

        const marker = new google.maps.Marker({
          map,
          position: center,
          draggable: true,
        });
        markerRef.current = marker;

        const circle = new google.maps.Circle({
          map,
          center,
          // radiusKm is the circle's diameter (label + backend field: diameter_km);
          // google.maps.Circle.radius expects an actual radius in meters.
          radius: (radiusKm / 2) * 1000,
          fillColor: "#4F46E5",
          fillOpacity: 0.12,
          strokeColor: "#4F46E5",
          strokeWeight: 2,
        });
        circleRef.current = circle;

        const autocomplete = new google.maps.places.Autocomplete(
          searchInputRef.current,
          {
            fields: ["geometry", "formatted_address", "name"],
          },
        );
        autocompleteRef.current = autocomplete;

        autocomplete.addListener("place_changed", () => {
          const place = autocomplete.getPlace();
          const location = place.geometry?.location;
          if (!location) return;
          const next = { lat: location.lat(), lng: location.lng() };
          onCenterChange(next);
          const label =
            place.formatted_address ?? place.name ?? searchInputRef.current?.value ?? "";
          onSearchTextChange(label);
          map.panTo(next);
          map.setZoom(12);
          marker.setPosition(next);
          circle.setCenter(next);
        });

        marker.addListener("dragend", () => {
          const pos = marker.getPosition();
          if (!pos) return;
          const next = { lat: pos.lat(), lng: pos.lng() };
          onCenterChange(next);
          circle.setCenter(next);
        });

        google.maps.event.trigger(map, "resize");
        map.setCenter(center);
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
      circleRef.current?.setMap(null);
      circleRef.current = null;
      markerRef.current?.setMap(null);
      markerRef.current = null;
      mapRef.current = null;
    };
    // Init once when modal opens; center/radius sync in other effects.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, intl]);

  useEffect(() => {
    if (!mapReady || !circleRef.current || !markerRef.current || !mapRef.current) {
      return;
    }
    circleRef.current.setRadius((radiusKm / 2) * 1000);
  }, [radiusKm, mapReady]);

  useEffect(() => {
    if (!mapReady || !circleRef.current || !markerRef.current || !mapRef.current) {
      return;
    }
    circleRef.current.setCenter(center);
    markerRef.current.setPosition(center);
    mapRef.current.setCenter(center);
  }, [center.lat, center.lng, mapReady]);

  useEffect(() => {
    if (!active || !mapReady || !mapRef.current) return;
    const id = window.requestAnimationFrame(() => {
      google.maps.event.trigger(mapRef.current!, "resize");
      mapRef.current?.setCenter(center);
    });
    return () => window.cancelAnimationFrame(id);
  }, [active, mapReady, center]);

  return (
    <div className="flex flex-col gap-4 px-4">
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
          className="h-[38px] w-full rounded-lg border border-[#D1D5DB] bg-white py-2 pe-9 ps-9 text-sm text-[#111827] outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20"
          autoComplete="off"
        />
        {searchText ? (
          <button
            type="button"
            onClick={() => onSearchTextChange("")}
            className="absolute end-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md border-0 bg-transparent text-[#6B7280] hover:bg-[#F3F4F6] cursor-pointer"
            aria-label={intl.formatMessage({
              id: "settings.requestsBookings.clearSearch",
            })}
          >
            <FiX size={16} />
          </button>
        ) : null}
      </div>

      <div className="relative h-[300px] overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#F3F4F6]">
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

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="range"
          min={1}
          max={500}
          step={1}
          value={radiusKm}
          onChange={(e) => {
            const v = Number(e.target.value);
            onRadiusKmChange(Math.max(1, Math.min(500, v || 1)));
          }}
          className="min-w-[120px] flex-1 accent-[#15803D]"
          aria-label={intl.formatMessage({
            id: "settings.requestsBookings.zoneRadiusLabel",
          })}
        />
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={1}
            max={500}
            value={radiusKm}
            onChange={(e) => {
              const v = Number(e.target.value);
              onRadiusKmChange(Math.max(1, Math.min(500, v || 1)));
            }}
            className="h-[38px] w-[72px] rounded-lg border border-[#D1D5DB] bg-white px-2 text-center text-sm outline-none focus:border-[#4F46E5]"
          />
          <span className="text-sm text-[#6B7280]">
            {intl.formatMessage({ id: "settings.requestsBookings.km" })}
          </span>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="ms-auto text-sm font-medium text-[#374151] underline-offset-2 hover:underline cursor-pointer border-0 bg-transparent"
        >
          {intl.formatMessage({ id: "settings.requestsBookings.resetArea" })}
        </button>
      </div>
    </div>
  );
}

export { DEFAULT_CENTER as SERVICE_AREA_DEFAULT_CENTER };
