"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, MapPin, X } from "lucide-react";
import PublicNavbar from "@/components/venues/PublicNavbar";
import PublicFooter from "@/components/venues/PublicFooter";
import EventTypeCard from "@/components/venues/EventTypeCard";
import { getEventTypes, getPublicCities } from "@/lib/venuesApi";

function readLocationFromParams(searchParams) {
  return {
    city: searchParams.get("city") || "",
    lat: searchParams.get("lat") || "",
    lng: searchParams.get("lng") || "",
    radiusKm: searchParams.get("radiusKm") || ""
  };
}

function EventsPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const [location, setLocation] = useState(() => readLocationFromParams(searchParams));
  const [eventTypes, setEventTypes] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [totalVenues, setTotalVenues] = useState(0);

  useEffect(() => {
    setLocation(readLocationFromParams(searchParams));
  }, [searchParams]);

  const fetchEventTypes = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getEventTypes(location);
      if (res.success && res.data) {
        setEventTypes(res.data.eventTypes || []);
        setTotalVenues(res.data.total || 0);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [location]);

  useEffect(() => {
    fetchEventTypes();
  }, [fetchEventTypes]);

  useEffect(() => {
    getPublicCities().catch(() => ({ cities: [] })).then((res) => {
      setCities(res.cities || []);
    });
  }, []);

  function updateLocation(patch) {
    const nextLocation = { ...location, ...patch };
    setLocation(nextLocation);
    const params = new URLSearchParams();
    Object.entries(nextLocation).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        params.set(key, String(value));
      }
    });
    const qs = params.toString();
    router.replace(`/events${qs ? `?${qs}` : ""}`, { scroll: false });
  }

  function handleUseMyLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError("Geolocation is not supported in this browser.");
      return;
    }
    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        updateLocation({
          lat: pos.coords.latitude.toFixed(5),
          lng: pos.coords.longitude.toFixed(5),
          city: "",
          radiusKm: "25"
        });
      },
      () => {
        setLocating(false);
        setError("Location permission denied. Search by city name instead.");
      },
      { timeout: 8000 }
    );
  }

  function clearLocation() {
    const empty = { city: "", lat: "", lng: "", radiusKm: "" };
    setLocation(empty);
    router.replace("/events", { scroll: false });
  }

  const hasLocation = location.city || (location.lat && location.lng);
  const locationLabel = location.city 
    ? location.city 
    : location.lat && location.lng 
      ? "Near my location" 
      : "All locations";

  const eventQuery = new URLSearchParams();
  ["city", "lat", "lng", "radiusKm"].forEach((key) => {
    const value = location[key];
    if (value !== undefined && value !== null && String(value).trim()) {
      eventQuery.set(key, String(value));
    }
  });
  const eventQueryString = eventQuery.toString();

  return (
    <div className="min-h-screen bg-ivory">
      <PublicNavbar />
      <main>
        <section className="border-b border-[#E5E0D5] bg-white">
          <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-3xl"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                Plan by occasion
              </p>
              <h1 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">
                Find the perfect venue for every celebration
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-muted sm:text-base">
                Explore venues for weddings, receptions, engagements, corporate events,
                and every moment worth celebrating.
              </p>
            </motion.div>

            <div className="mt-8 rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] p-4">
              <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
                <div>
                  <label htmlFor="event-city" className="mb-1.5 block text-xs font-semibold text-ink">
                    City or locality
                  </label>
                  <input
                    id="event-city"
                    type="text"
                    list="event-cities"
                    value={location.city}
                    onChange={(event) =>
                      updateLocation({
                        city: event.target.value,
                        lat: "",
                        lng: "",
                        radiusKm: ""
                      })
                    }
                    placeholder="Pune, Mumbai, Nashik..."
                    className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm outline-none focus:border-emerald"
                  />
                  <datalist id="event-cities">
                    {cities.map((city) => (
                      <option key={city.city} value={city.city} />
                    ))}
                  </datalist>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleUseMyLocation}
                    disabled={locating}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition ${
                      location.lat && location.lng
                        ? "border-emerald bg-emerald text-white"
                        : "border-[#DFDBD0] bg-white text-ink hover:border-emerald"
                    }`}
                  >
                    {locating ? <Loader2 size={16} className="animate-spin" /> : <MapPin size={16} />}
                    {locating ? "Locating..." : "Near me"}
                  </button>
                  {hasLocation && (
                    <button
                      type="button"
                      onClick={clearLocation}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#DFDBD0] bg-white px-4 text-sm font-semibold text-ink hover:border-emerald"
                    >
                      <X size={16} />
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                {locationLabel}
              </p>
              <h2 className="mt-2 font-display text-3xl text-ink">Choose an occasion</h2>
            </div>
            {totalVenues > 0 && (
              <p className="text-sm text-muted">
                {totalVenues} {totalVenues === 1 ? "venue" : "venues"} available
              </p>
            )}
          </div>

          {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-8 flex min-h-48 items-center justify-center">
              <Loader2 size={28} className="animate-spin text-emerald" />
            </div>
          ) : eventTypes.length > 0 ? (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {eventTypes.map((eventType) => (
                <EventTypeCard
                  key={eventType.id || eventType.slug}
                  eventType={eventType}
                  href={`/events/${eventType.slug}${eventQueryString ? `?${eventQueryString}` : ""}`}
                  isLarge
                />
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-[#E5E0D5] bg-white px-6 py-12 text-center">
              <p className="font-display text-xl text-ink">No event types found</p>
              <p className="mt-2 text-sm text-muted">Try clearing the location and searching again.</p>
              <button
                type="button"
                onClick={clearLocation}
                className="mt-5 rounded-xl bg-emerald px-5 py-2.5 text-sm font-semibold text-white"
              >
                Show all locations
              </button>
            </div>
          )}
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}

export default function EventsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ivory" />}>
      <EventsPageContent />
    </Suspense>
  );
}