"use client";

import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Ban,
  CheckCircle2,
  Heart,
  MapPin,
  Scale,
  Sparkles,
  Users
} from "lucide-react";
import { formatCategoryLabel, formatINR } from "../../lib/constants";
import { useShortlist } from "../../lib/shortlist";
import { EventChips } from "./EventChips";

const STATUS_CONFIG = {
  available: {
    icon: CheckCircle2,
    color: "text-emerald",
    bg: "bg-emerald-pale/90",
    label: "Available"
  },
  limited: {
    icon: AlertCircle,
    color: "text-[#7C5616]",
    bg: "bg-[#FBF0D6]/95",
    label: "Limited"
  },
  unavailable: {
    icon: Ban,
    color: "text-[#9A342B]",
    bg: "bg-red-50/95",
    label: "Unavailable"
  }
};

export default function VenueCard({
  venue,
  selectedDate,
  selectedSlot,
  categories = []
}) {
  const { isSaved, isCompared, toggleSave, toggleCompare } = useShortlist();
  const saved = isSaved(venue.slug);
  const compared = isCompared(venue.slug);

  const coverUrl =
    venue.coverImage ||
    venue.images?.[0] ||
    venue.media?.[0]?.url ||
    venue.media?.[0] ||
    "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80";

  const priceAmount =
    typeof venue.priceMin === "number" ? venue.priceMin : venue.price?.amount ?? null;
  const capacity = venue.maxCapacity ?? venue.halls?.[0]?.capacity ?? null;

  let availabilityStatus = null;
  if (selectedDate && venue.availability) {
    const dayInfo = venue.availability.find((a) => a.date === selectedDate);
    if (dayInfo) {
      availabilityStatus = dayInfo.status;
      const slotAvailable = selectedSlot ? dayInfo[selectedSlot] : dayInfo.day || dayInfo.evening;
      if (slotAvailable === false) availabilityStatus = "unavailable";
    }
  } else if (selectedDate) {
    availabilityStatus = "available";
  }

  const statusConfig = availabilityStatus ? STATUS_CONFIG[availabilityStatus] : null;
  const StatusIcon = statusConfig?.icon;

  const detailHref = `/venues/${venue.slug}${
    selectedDate ? `?date=${selectedDate}${selectedSlot ? `&slot=${selectedSlot}` : ""}` : ""
  }`;

  function handleSaveClick(event) {
    event.preventDefault();
    event.stopPropagation();
    toggleSave(venue);
  }

  function handleCompareClick(event) {
    event.preventDefault();
    event.stopPropagation();
    toggleCompare(venue);
  }

  return (
    <Link
      href={detailHref}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#E5E0D5] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-card"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#EFECE3]">
        <Image
          src={coverUrl}
          alt={venue.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          {venue.isFeatured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald/90 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
              <Sparkles size={11} className="text-gold" />
              Featured
            </span>
          )}
          {statusConfig && StatusIcon && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusConfig.bg} ${statusConfig.color}`}
            >
              <StatusIcon size={11} />
              {statusConfig.label}
            </span>
          )}
          {typeof venue.distanceKm === "number" && (
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-ink backdrop-blur-xs">
              {venue.distanceKm} km away
            </span>
          )}
        </div>

        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCompareClick}
            aria-label={compared ? "Remove from compare" : "Add to compare"}
            title={compared ? "In comparison" : "Compare venue"}
            className={`flex h-8 w-8 items-center justify-center rounded-full border transition backdrop-blur-xs ${
              compared
                ? "border-emerald bg-emerald text-white"
                : "border-white/70 bg-white/90 text-ink hover:border-emerald hover:text-emerald"
            }`}
          >
            <Scale size={14} />
          </button>
          <button
            type="button"
            onClick={handleSaveClick}
            aria-label={saved ? "Remove from saved" : "Save venue"}
            title={saved ? "Saved" : "Save to shortlist"}
            className={`flex h-8 w-8 items-center justify-center rounded-full border transition backdrop-blur-xs ${
              saved
                ? "border-gold bg-[#FBF4E4] text-gold"
                : "border-white/70 bg-white/90 text-ink hover:border-gold hover:text-gold"
            }`}
          >
            <Heart size={14} className={saved ? "fill-gold" : ""} />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
            {formatCategoryLabel(venue.category, categories)}
          </p>
          <h3 className="mt-1 font-display text-xl text-emerald transition-colors group-hover:text-emerald-light line-clamp-1">
            {venue.name}
          </h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
            <MapPin size={13} className="shrink-0 text-emerald" />
            <span className="truncate">
              {venue.city}
              {venue.state ? `, ${venue.state}` : ""}
            </span>
          </p>

          <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
            {capacity && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#DFDBD0] bg-[#FAF8F3] px-2.5 py-1 text-[11px] font-medium text-ink">
                <Users size={11} className="text-muted" />
                Up to {capacity.toLocaleString("en-IN")}
              </span>
            )}
            {venue.indoorOutdoor && (
              <span className="rounded-full border border-[#DFDBD0] bg-[#FAF8F3] px-2.5 py-1 text-[11px] font-medium capitalize text-ink">
                {venue.indoorOutdoor === "both" ? "Indoor & Outdoor" : venue.indoorOutdoor}
              </span>
            )}
          </div>

          {venue.suitableEvents && venue.suitableEvents.length > 0 && (
            <div className="mt-3">
              <EventChips suitableEvents={venue.suitableEvents} maxChips={2} />
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#F0EDE5] pt-3.5">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-muted">
              Starting from
            </span>
            <p className="font-display text-lg text-emerald">
              {priceAmount !== null ? formatINR(priceAmount) : "On request"}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-xl border border-emerald/25 bg-emerald-pale/60 px-3 py-2 text-xs font-semibold text-emerald transition group-hover:bg-emerald group-hover:text-white">
            View & enquire
            <ArrowUpRight size={13} />
          </span>
        </div>
      </div>
    </Link>
  );
}
