"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Loader2, MapPin, Scale, X } from "lucide-react";
import PublicNavbar from "@/components/venues/PublicNavbar";
import PublicFooter from "@/components/venues/PublicFooter";
import FilterBar from "@/components/venues/FilterBar";
import VenueCard from "@/components/venues/VenueCard";
import {
  getPublicCategories,
  getPublicCities,
  searchVenues
} from "@/lib/venuesApi";
import { useShortlist } from "@/lib/shortlist";
import { formatCategoryLabel } from "@/lib/constants";

function readFiltersFromParams(searchParams) {
  return {
    lat: searchParams.get("lat") || "",
    lng: searchParams.get("lng") || "",
    radiusKm: searchParams.get("radiusKm") || "",
    city: searchParams.get("city") || "",
    pincode: searchParams.get("pincode") || "",
    minPrice: searchParams.get("minPrice") || "",
    maxPrice: searchParams.get("maxPrice") || "",
    minCapacity: searchParams.get("minCapacity") || "",
    category: searchParams.get("category") || "",
    indoorOutdoor: searchParams.get("indoorOutdoor") || "",
    amenities: searchParams.get("amenities") || "",
    date: searchParams.get("date") || "",
    slot: searchParams.get("slot") || "",
    sort: searchParams.get("sort") || ""
  };
}

function SearchPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { compare, clearCompare } = useShortlist();

  const [filters, setFilters] = useState(() => readFiltersFromParams(searchParams));
  const [venues, setVenues] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setFilters(readFiltersFromParams(searchParams));
  }, [searchParams]);

  useEffect(() => {
    Promise.all([
      getPublicCategories().catch(() => ({ categories: [] })),
      getPublicCities().catch(() => ({ cities: [] }))
    ]).then(([catsRes, citiesRes]) => {
      setCategories(catsRes.categories || []);
      setCities(citiesRes.cities || []);
    });
  }, []);

  const fetchVenues = useCallback(async (activeFilters, pageNum = 1, append = false) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError("");

    try {
      const res = await searchVenues({ ...activeFilters, page: pageNum, limit: 12 });
      const payload = res.data || {};
      const nextVenues = payload.venues || [];
      setVenues((prev) => (append ? [...prev, ...nextVenues] : nextVenues));
      setTotal(payload.total || 0);
      setPage(payload.page || pageNum);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    fetchVenues(filters, 1, false);
  }, [filters, fetchVenues]);

  function updateFilters(patch) {
    const nextFilters = { ...filters, ...patch };
    setFilters(nextFilters);
    const params = new URLSearchParams();
    Object.entries(nextFilters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        params.set(key, String(value));
      }
    });
    const qs = params.toString();
    router.replace(`/search${qs ? `?${qs}` : ""}`, { scroll: false });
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
        updateFilters({
          lat: pos.coords.latitude.toFixed(5),
          lng: pos.coords.longitude.toFixed(5),
          city: "",
          sort: "distance"
        });
      },
      () => {
        setLocating(false);
        setError("Location permission denied. Search by city name or PIN instead.");
      },
      { timeout: 8000 }
    );
  }

  function clearAllFilters() {
    const empty = readFiltersFromParams(new URLSearchParams());
    setFilters(empty);
    router.replace("/search", { scroll: false });
  }

  const hasMore = venues.length < total;
  const activeChips = [];
  if (filters.lat && filters.lng) activeChips.push({ key: "geo", label: "Near my location", clear: { lat: "", lng: "", sort: "" } });
  if (filters.city) activeChips.push({ key: "city", label: filters.city, clear: { city: "" } });
  if (filters.category) activeChips.push({ key: "category", label: formatCategoryLabel(filters.category, categories), clear: { category: "" } });
  if (filters.date) activeChips.push({ key: "date", label: filters.date, clear: { date: "", slot: "" } });
  if (filters.slot) activeChips.push({ key: "slot", label: `${filters.slot} slot`, clear: { slot: "" } });
  if (filters.minCapacity) activeChips.push({ key: "minCapacity", label: `${filters.minCapacity}+ guests`, clear: { minCapacity: "" } });
  if (filters.maxPrice) activeChips.push({ key: "maxPrice", label: `Up to ₹${Number(filters.maxPrice).toLocaleString("en-IN")}`, clear: { maxPrice: "" } });
  if (filters.indoorOutdoor) activeChips.push({ key: "indoorOutdoor", label: filters.indoorOutdoor, clear: { indoorOutdoor: "" } });
  if (filters.amenities) activeChips.push({ key: "amenities", label: filters.amenities, clear: { amenities: "" } });

  return (
    <div className="min-h-screen bg-ivory text-ink">
      <PublicNavbar />

      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              Discover spaces
            </p>
            <h1 className="mt-2 font-display text-4xl text-emerald sm:text-5xl">
              Find your venue
            </h1>
            <p className="mt-2 text-sm text-muted">
              Search by city, live location, date & slot, capacity, and amenities.
            </p>
          </div>
          <Link
            href="/saved"
            className="inline-flex items-center gap-2 rounded-xl border border-[#DFDBD0] bg-white px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-emerald"
          >
            <Scale size={14} className="text-emerald" />
            Compare ({compare.length}/3)
          </Link>
        </div>

        <FilterBar
          filters={filters}
          categories={categories}
          cities={cities}
          onFiltersChange={updateFilters}
          onUseMyLocation={handleUseMyLocation}
          locating={locating}
        />

        {activeChips.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted">Active filters:</span>
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => updateFilters(chip.clear)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDBD0] bg-white px-3 py-1 text-xs font-medium text-ink hover:border-emerald"
              >
                {chip.label}
                <X size={12} className="text-muted" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAllFilters}
              className="ml-1 text-xs font-semibold text-emerald underline underline-offset-2"
            >
              Clear all
            </button>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between">
          <p className="text-sm text-muted">
            {loading
              ? "Searching approved venues..."
              : total === 0
                ? "No matching venues found"
                : `Showing ${venues.length} of ${total} venue${total !== 1 ? "s" : ""}`}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-[#E6C3BE] bg-[#FDF1EF] px-5 py-4 text-sm text-[#8D2F26]"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-80 animate-pulse rounded-3xl border border-[#E5E0D5] bg-white/80"
              />
            ))}
          </div>
        ) : venues.length === 0 && !error ? (
          <div className="mt-12 rounded-3xl border border-dashed border-[#D8D3C6] bg-white/75 px-6 py-16 text-center">
            <MapPin className="mx-auto h-12 w-12 text-muted/60" />
            <h2 className="mt-4 font-display text-2xl text-ink">No venues match these filters</h2>
            <p className="mt-2 text-sm text-muted">
              Try widening your search radius, picking another city, or clearing date filters.
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-6 rounded-xl bg-emerald px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-light"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {venues.map((venue) => (
              <motion.div
                key={venue.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
              >
                <VenueCard
                  venue={venue}
                  selectedDate={filters.date}
                  selectedSlot={filters.slot}
                  categories={categories}
                />
              </motion.div>
            ))}
          </div>
        )}

        {hasMore && !loading && (
          <div className="mt-10 text-center">
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => fetchVenues(filters, page + 1, true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DFDBD0] bg-white px-6 py-3 text-sm font-semibold text-ink transition hover:border-emerald hover:text-emerald disabled:opacity-60"
            >
              {loadingMore ? (
                <>
                  <Loader2 size={15} className="animate-spin" /> Loading more...
                </>
              ) : (
                "Load more venues"
              )}
            </button>
          </div>
        )}
      </main>

      {compare.length > 0 && (
        <div className="sticky bottom-4 z-30 mx-auto max-w-3xl px-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald/25 bg-emerald px-5 py-3.5 text-white shadow-2xl">
            <div className="flex items-center gap-2.5 text-xs">
              <Scale size={16} className="text-gold" />
              <span>
                <strong>{compare.length}/3</strong> selected to compare:{" "}
                <span className="text-white/80">{compare.map((v) => v.name).join(" · ")}</span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearCompare}
                className="rounded-lg px-2.5 py-1.5 text-xs text-white/80 hover:text-white"
              >
                Clear
              </button>
              <Link
                href="/saved#compare"
                className="inline-flex items-center gap-1 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-emerald hover:bg-ivory"
              >
                Compare now <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      )}

      <PublicFooter />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-ivory" aria-busy="true" />}>
      <SearchPageContent />
    </Suspense>
  );
}
