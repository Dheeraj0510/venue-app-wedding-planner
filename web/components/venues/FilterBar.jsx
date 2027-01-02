"use client";

import { useState } from "react";
import { Check, LocateFixed, SlidersHorizontal, X } from "lucide-react";
import { AMENITY_OPTIONS } from "../../lib/constants";
import { getTodayIndiaYmd } from "../../lib/muhurthamDates";
import { EVENT_TYPES } from "../../mock/eventTypes";

const SLOT_OPTIONS = [
  { value: "full", label: "Full day" },
  { value: "day", label: "Day" },
  { value: "evening", label: "Evening" }
];

// Event type options for the filter
const EVENT_TYPE_OPTIONS = EVENT_TYPES.map((et) => ({
  value: et.slug,
  label: et.name
}));

export default function FilterBar({
  filters,
  categories = [],
  cities = [],
  eventTypes = [],
  onFiltersChange,
  onUseMyLocation,
  locating = false
}) {
  const [expanded, setExpanded] = useState(false);
  const todayYmd = getTodayIndiaYmd();

  const selectedAmenities = filters.amenities
    ? filters.amenities.split(",").map((a) => a.trim()).filter(Boolean)
    : [];

  const selectedEventTypes = filters.eventType
    ? filters.eventType.split(",").map((a) => a.trim()).filter(Boolean)
    : [];

  function toggleAmenity(amenity) {
    const exists = selectedAmenities.includes(amenity);
    const next = exists
      ? selectedAmenities.filter((item) => item !== amenity)
      : [...selectedAmenities, amenity];
    onFiltersChange({ amenities: next.join(",") });
  }

  function toggleEventType(eventType) {
    const exists = selectedEventTypes.includes(eventType);
    const next = exists
      ? selectedEventTypes.filter((item) => item !== eventType)
      : [...selectedEventTypes, eventType];
    onFiltersChange({ eventType: next.join(",") });
  }

  const extraActiveCount = [
    filters.category,
    filters.indoorOutdoor,
    filters.minCapacity,
    filters.maxPrice,
    filters.pincode,
    selectedAmenities.length > 0 ? "amenities" : "",
    selectedEventTypes.length > 0 ? "eventType" : ""
  ].filter(Boolean).length;

  return (
    <div className="rounded-3xl border border-[#E5E0D5] bg-white p-4 shadow-sm sm:p-5">
      <div className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1.1fr_auto] lg:items-end">
        <div>
          <label
            htmlFor="filter-city"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-gold"
          >
            City or locality
          </label>
          <div className="flex gap-2">
            <input
              id="filter-city"
              type="text"
              list="search-cities-list"
              value={filters.city || ""}
              onChange={(e) =>
                onFiltersChange({
                  city: e.target.value,
                  lat: "",
                  lng: ""
                })
              }
              placeholder="Pune, Mumbai, Nashik..."
              className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald"
            />
            <datalist id="search-cities-list">
              {cities.map((c) => (
                <option key={c.city} value={c.city} />
              ))}
            </datalist>
            <button
              type="button"
              disabled={locating}
              onClick={onUseMyLocation}
              title="Use my current location"
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                filters.lat && filters.lng
                  ? "border-emerald bg-emerald text-white"
                  : "border-[#DFDBD0] bg-[#FAF8F3] text-ink hover:border-emerald"
              }`}
            >
              <LocateFixed size={15} />
              <span className="hidden sm:inline">{locating ? "Locating..." : "Near me"}</span>
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="filter-date"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-gold"
          >
            Event date
          </label>
          <input
            id="filter-date"
            type="date"
            min={todayYmd}
            value={filters.date || ""}
            onChange={(e) =>
              onFiltersChange({
                date: e.target.value,
                slot: e.target.value ? filters.slot : ""
              })
            }
            className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald"
          />
        </div>

        <div>
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
            Session / Slot
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SLOT_OPTIONS.map((opt) => {
              const active = filters.slot === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onFiltersChange({ slot: active ? "" : opt.value })}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? "border-emerald bg-emerald-pale text-emerald"
                      : "border-[#DFDBD0] bg-white text-muted hover:border-emerald hover:text-ink"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
              expanded || extraActiveCount > 0
                ? "border-emerald bg-emerald-pale/60 text-emerald"
                : "border-[#DFDBD0] bg-white text-ink hover:border-emerald"
            }`}
          >
            <SlidersHorizontal size={15} />
            More filters
            {extraActiveCount > 0 && (
              <span className="rounded-full bg-emerald px-1.5 py-0.5 text-[10px] text-white">
                {extraActiveCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-5 space-y-5 border-t border-[#EFECE4] pt-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Category</span>
              <select
                value={filters.category || ""}
                onChange={(e) => onFiltersChange({ category: e.target.value })}
                className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3 py-2.5 text-xs outline-none focus:border-emerald"
              >
                <option value="">All categories</option>
                {categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Setting</span>
              <select
                value={filters.indoorOutdoor || ""}
                onChange={(e) => onFiltersChange({ indoorOutdoor: e.target.value })}
                className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3 py-2.5 text-xs outline-none focus:border-emerald"
              >
                <option value="">Any setting</option>
                <option value="indoor">Indoor</option>
                <option value="outdoor">Outdoor</option>
                <option value="both">Indoor & Outdoor</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Min guests</span>
              <input
                type="number"
                min={1}
                value={filters.minCapacity || ""}
                onChange={(e) => onFiltersChange({ minCapacity: e.target.value })}
                placeholder="e.g. 300"
                className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3 py-2.5 text-xs outline-none focus:border-emerald"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Max price (INR)</span>
              <input
                type="number"
                min={0}
                value={filters.maxPrice || ""}
                onChange={(e) => onFiltersChange({ maxPrice: e.target.value })}
                placeholder="e.g. 150000"
                className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3 py-2.5 text-xs outline-none focus:border-emerald"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Sort by</span>
              <select
                value={filters.sort || (filters.lat ? "distance" : "featured")}
                onChange={(e) => onFiltersChange({ sort: e.target.value })}
                className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3 py-2.5 text-xs outline-none focus:border-emerald"
              >
                {filters.lat && filters.lng && <option value="distance">Nearest first</option>}
                <option value="featured">Featured first</option>
                <option value="price">Price: low to high</option>
              </select>
            </label>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">Event type</span>
              {selectedEventTypes.length > 0 && (
                <button
                  type="button"
                  onClick={() => onFiltersChange({ eventType: "" })}
                  className="inline-flex items-center gap-1 text-xs text-muted hover:text-emerald"
                >
                  <X size={12} /> Clear event types
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {EVENT_TYPE_OPTIONS.map((opt) => {
                const active = selectedEventTypes.includes(opt.value);
                // Get venue count for this event type if available
                const eventTypeData = eventTypes.find((et) => et.slug === opt.value);
                const count = eventTypeData?.venueCount ?? 0;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleEventType(opt.value)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? "border-emerald bg-emerald-pale text-emerald"
                        : "border-[#DFDBD0] bg-[#FAF8F3] text-muted hover:border-emerald hover:text-ink"
                    }`}
                  >
                    {active && <Check size={12} />}
                    {opt.label}
                    {count > 0 && !active && (
                      <span className="ml-1 rounded-full bg-emerald-pale px-1.5 py-0.5 text-[10px] font-semibold text-emerald">
                        {count}
                      </span>
                    )}
                    {count === 0 && !active && (
                      <span className="ml-1 rounded-full bg-[#F5F0E8] px-1.5 py-0.5 text-[10px] font-medium text-muted">
                        0
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">Must-have amenities</span>
              {selectedAmenities.length > 0 && (
                <button
                  type="button"
                  onClick={() => onFiltersChange({ amenities: "" })}
                  className="inline-flex items-center gap-1 text-xs text-muted hover:text-emerald"
                >
                  <X size={12} /> Clear amenities
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {AMENITY_OPTIONS.map((amenity) => {
                const active = selectedAmenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => toggleAmenity(amenity)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? "border-emerald bg-emerald-pale text-emerald"
                        : "border-[#DFDBD0] bg-[#FAF8F3] text-muted hover:border-emerald hover:text-ink"
                    }`}
                  >
                    {active && <Check size={12} />}
                    {amenity}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
