"use client";

import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Compass, Loader2, MapPin, Search } from "lucide-react";

const DEFAULT_CENTER = [73.8567, 18.5204]; // Pune fallback center when no coordinates set yet

function extractPlaceDetails(feature) {
  const context = feature.context || [];
  const findCtx = (prefix) => context.find((item) => item.id?.startsWith(prefix))?.text || "";

  const city =
    (feature.id?.startsWith("place.") ? feature.text : "") ||
    findCtx("place.") ||
    findCtx("locality.");
  const state = findCtx("region.");
  const rawPin =
    (feature.id?.startsWith("postcode.") ? feature.text : "") || findCtx("postcode.");
  const pincodeMatch = String(rawPin).match(/\d{6}/);

  return {
    address: feature.place_name || feature.text || "",
    city,
    state,
    pincode: pincodeMatch ? pincodeMatch[0] : ""
  };
}

export default function LocationPicker({
  latitude,
  longitude,
  onCoordinatesChange,
  onPlaceSelect,
  fieldErrors = {}
}) {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onCoordsRef = useRef(onCoordinatesChange);
  onCoordsRef.current = onCoordinatesChange;

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [mapError, setMapError] = useState("");

  const parsedLat = Number(latitude);
  const parsedLng = Number(longitude);
  const hasValidCoords =
    latitude !== "" &&
    longitude !== "" &&
    Number.isFinite(parsedLat) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    Number.isFinite(parsedLng) &&
    parsedLng >= -180 &&
    parsedLng <= 180;

  useEffect(() => {
    if (!token || !containerRef.current) return undefined;

    mapboxgl.accessToken = token;
    const initialCenter = hasValidCoords ? [parsedLng, parsedLat] : DEFAULT_CENTER;

    let map;
    try {
      map = new mapboxgl.Map({
        container: containerRef.current,
        style: "mapbox://styles/mapbox/streets-v12",
        center: initialCenter,
        zoom: hasValidCoords ? 14 : 11
      });
    } catch (err) {
      setMapError(err.message || "Could not initialize Mapbox map.");
      return undefined;
    }

    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");

    const marker = new mapboxgl.Marker({ color: "#123D32", draggable: true })
      .setLngLat(initialCenter)
      .addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLngLat();
      onCoordsRef.current(pos.lat.toFixed(6), pos.lng.toFixed(6));
    });

    map.on("click", (event) => {
      const { lng, lat } = event.lngLat;
      marker.setLngLat([lng, lat]);
      onCoordsRef.current(lat.toFixed(6), lng.toFixed(6));
    });

    map.on("error", () => {
      setMapError("Map tiles could not load. Check your NEXT_PUBLIC_MAPBOX_TOKEN.");
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      marker.remove();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [token]);

  // Keep marker synced if coordinates change via search or manual inputs.
  useEffect(() => {
    if (!mapRef.current || !markerRef.current || !hasValidCoords) return;
    const current = markerRef.current.getLngLat();
    if (
      Math.abs(current.lat - parsedLat) > 0.00001 ||
      Math.abs(current.lng - parsedLng) > 0.00001
    ) {
      markerRef.current.setLngLat([parsedLng, parsedLat]);
      mapRef.current.flyTo({ center: [parsedLng, parsedLat], zoom: Math.max(mapRef.current.getZoom(), 14) });
    }
  }, [hasValidCoords, parsedLat, parsedLng]);

  async function handleSearch(event) {
    event.preventDefault();
    if (!token) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchError("Enter at least 2 characters to search an address.");
      return;
    }

    setSearching(true);
    setSearchError("");
    try {
      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
        trimmed
      )}.json?access_token=${encodeURIComponent(token)}&country=IN&limit=5`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Address search failed. Please try again or drop the pin manually.");
      }
      const data = await response.json();
      setResults(data.features || []);
      if (!data.features || data.features.length === 0) {
        setSearchError("No matching Indian addresses found. Try a nearby landmark or area.");
      }
    } catch (err) {
      setSearchError(err.message);
    } finally {
      setSearching(false);
    }
  }

  function handleSelectFeature(feature) {
    const [lng, lat] = feature.center || [];
    if (typeof lat === "number" && typeof lng === "number") {
      onCoordinatesChange(lat.toFixed(6), lng.toFixed(6));
      if (markerRef.current && mapRef.current) {
        markerRef.current.setLngLat([lng, lat]);
        mapRef.current.flyTo({ center: [lng, lat], zoom: 15 });
      }
    }

    if (onPlaceSelect) {
      onPlaceSelect(extractPlaceDetails(feature));
    }

    setQuery(feature.place_name || feature.text || "");
    setResults([]);
    setSearchError("");
  }

  return (
    <div className="rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Compass size={17} className="mt-0.5 shrink-0 text-gold" />
          <div>
            <p className="text-xs font-semibold text-ink">Pinpoint venue location</p>
            <p className="mt-0.5 text-xs text-muted">
              Search an address in India, then click the map or drag the emerald marker to fine-tune.
            </p>
          </div>
        </div>
      </div>

      {!token ? (
        <div className="rounded-xl border border-[#E3CFA4] bg-[#FBF6EA] px-4 py-3 text-xs leading-5 text-[#6F5019]">
          <strong>Map preview unavailable:</strong> <code>NEXT_PUBLIC_MAPBOX_TOKEN</code> is not
          configured. Enter latitude and longitude manually below.
        </div>
      ) : (
        <>
          <div className="relative">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleSearch(e);
                    }
                  }}
                  placeholder="Search venue locality or street (e.g. Baner Road, Pune)"
                  className="w-full rounded-xl border border-[#DFDBD0] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald"
                />
              </div>
              <button
                type="button"
                disabled={searching}
                onClick={handleSearch}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-light disabled:opacity-60"
              >
                {searching ? <Loader2 size={14} className="animate-spin" /> : <MapPin size={14} />}
                Find
              </button>
            </div>

            {results.length > 0 && (
              <ul className="mt-2 max-h-52 overflow-y-auto rounded-xl border border-[#DFDBD0] bg-white shadow-card">
                {results.map((feature) => (
                  <li key={feature.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectFeature(feature)}
                      className="flex w-full items-start gap-2.5 border-b border-[#F2EFE8] px-4 py-2.5 text-left text-xs transition last:border-b-0 hover:bg-[#FAF6EF]"
                    >
                      <MapPin size={13} className="mt-0.5 shrink-0 text-emerald" />
                      <span className="text-ink">{feature.place_name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {searchError && (
              <p className="mt-2 text-xs text-[#9A342B]">{searchError}</p>
            )}
          </div>

          {mapError && (
            <p className="rounded-xl border border-[#E3CFA4] bg-[#FBF6EA] px-3.5 py-2.5 text-xs text-[#6F5019]">
              {mapError}
            </p>
          )}

          <div
            ref={containerRef}
            className="h-72 w-full overflow-hidden rounded-2xl border border-[#DFDBD0] bg-[#ECE8DD]"
          />
        </>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-ink">
            Latitude (-90 to 90) <span className="text-red-700">*</span>
          </span>
          <input
            type="number"
            step="any"
            value={latitude}
            onChange={(e) => onCoordinatesChange(e.target.value, longitude)}
            placeholder="18.5204"
            className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-2.5 text-sm outline-none focus:border-emerald"
          />
          {fieldErrors.latitude && (
            <p className="mt-1.5 text-xs text-red-700">{fieldErrors.latitude}</p>
          )}
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-ink">
            Longitude (-180 to 180) <span className="text-red-700">*</span>
          </span>
          <input
            type="number"
            step="any"
            value={longitude}
            onChange={(e) => onCoordinatesChange(latitude, e.target.value)}
            placeholder="73.8567"
            className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-2.5 text-sm outline-none focus:border-emerald"
          />
          {fieldErrors.longitude && (
            <p className="mt-1.5 text-xs text-red-700">{fieldErrors.longitude}</p>
          )}
        </label>
      </div>
    </div>
  );
}
