"use client";

import Link from "next/link";
import EventTypeIcon from "./EventTypeIcon";
import { getEventTypeDescription } from "../../mock/eventTypes";

const EVENT_TYPE_NAMES = {
  birthday: "Birthday",
  "baby-shower": "Baby shower",
  event: "Other events",
  party: "Party",
  meeting: "Meeting",
  engagement: "Engagement",
  wedding: "Wedding",
  conference: "Conference",
  reception: "Reception",
  banquet: "Banquet",
  "photo-shoot": "Photo shoot"
};

export function EventChip({ slug, className = "", showIcon = true }) {
  const name = EVENT_TYPE_NAMES[slug] || slug;
  const icon = getEventTypeDescription(slug) ? "" : ""; // We'll use the icon from eventTypes
  
  // Get icon from eventTypes
  let iconName = "Calendar";
  if (typeof window !== "undefined") {
    // We'll import dynamically or use a mapping
  }
  
  // Simple mapping
  const iconMap = {
    birthday: "Cake",
    "baby-shower": "Baby",
    event: "Calendar",
    party: "Music",
    meeting: "Users",
    engagement: "Gem",
    wedding: "Heart",
    conference: "Mic",
    reception: "GlassWater",
    banquet: "Utensils",
    "photo-shoot": "Camera"
  };
  
  iconName = iconMap[slug] || "Calendar";
  
  return (
    <Link
      href={`/events/${slug}`}
      className={`inline-flex items-center gap-1.5 rounded-full border border-[#DFDBD0] bg-white px-3 py-1 text-xs font-medium text-ink transition hover:border-emerald hover:text-emerald ${className}`}
      aria-label={`Browse ${name} venues`}
    >
      {showIcon && <EventTypeIcon iconName={iconName} size={12} className="text-emerald" />}
      <span>{name}</span>
    </Link>
  );
}

export function EventChips({ 
  suitableEvents = [], 
  maxChips = 2, 
  className = "",
  showMore = false 
}) {
  const chipsToShow = suitableEvents.slice(0, maxChips);
  const remaining = suitableEvents.length - maxChips;
  
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {chipsToShow.map((slug) => (
        <EventChip key={slug} slug={slug} />
      ))}
      {showMore && remaining > 0 && (
        <span className="inline-flex items-center rounded-full border border-[#DFDBD0] bg-white px-3 py-1 text-xs font-medium text-muted">
          +{remaining} more
        </span>
      )}
    </div>
  );
}