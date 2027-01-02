"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import EventTypeIcon from "./EventTypeIcon";

export default function EventTypeCard({ eventType, href, className = "", isLarge = false }) {
  const { slug, name, icon, venueCount } = eventType;
  const link = href || `/events/${slug}`;
  
  let countLabel;
  if (venueCount === 0) {
    countLabel = "No venues yet";
  } else if (venueCount === 1) {
    countLabel = "1 venue";
  } else {
    countLabel = `${venueCount} venues`;
  }
  
  const isQuiet = venueCount === 0;
  
  const baseClasses = `
    group flex flex-col items-center text-center rounded-2xl border transition
    ${isLarge ? "p-6 min-h-[200px]" : "p-4 min-h-[160px]"}
    ${isQuiet 
      ? "border-[#E5E0D5] bg-white/70 hover:border-emerald/50 hover:bg-white" 
      : "border-[#E5E0D5] bg-white hover:border-emerald hover:shadow-card"
    }
    ${className}
  `;
  
  const iconClasses = `
    flex h-14 w-14 items-center justify-center rounded-xl transition
    ${isQuiet ? "bg-[#F5F0E8] text-muted" : "bg-emerald-pale text-emerald group-hover:bg-emerald group-hover:text-white"}
  `;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Link
        href={link}
        className={baseClasses}
        aria-label={`Browse ${name} venues${venueCount > 0 ? `, ${venueCount} available` : ", no venues yet"}`}
      >
        <span className={iconClasses} aria-hidden="true">
          <EventTypeIcon iconName={icon} size={isLarge ? 28 : 22} />
        </span>
        <h3 className="mt-4 font-display text-lg text-ink group-hover:text-emerald transition-colors">
          {name}
        </h3>
        <p className={`mt-1.5 text-sm font-medium transition ${isQuiet ? "text-muted" : "text-emerald"}`}>
          {countLabel}
        </p>
      </Link>
    </motion.div>
  );
}