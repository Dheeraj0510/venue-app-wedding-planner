"use client";

import { useCallback, useEffect, useState } from "react";

const SAVED_KEY = "venueapp_saved_venues_v1";
const COMPARE_KEY = "venueapp_compare_venues_v1";
const EVENT_NAME = "venueapp:shortlist-changed";
const MAX_COMPARE = 3;

function readStorage(key) {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStorage(key, value) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(EVENT_NAME));
  } catch {
    // Ignore storage quota errors in private browsing.
  }
}

export function normalizeVenueSummary(venue) {
  if (!venue) return null;
  return {
    id: venue.id || venue._id || venue.slug,
    slug: venue.slug,
    name: venue.name,
    category: venue.category || "",
    city: venue.city || "",
    state: venue.state || "",
    address: venue.address || "",
    coverImage: venue.coverImage || venue.images?.[0] || venue.media?.[0]?.url || venue.media?.[0] || null,
    priceMin: typeof venue.priceMin === "number" ? venue.priceMin : venue.price?.amount ?? null,
    maxCapacity: venue.maxCapacity ?? venue.halls?.[0]?.capacity ?? null,
    amenities: venue.amenities || [],
    indoorOutdoor: venue.indoorOutdoor || null,
    isFeatured: Boolean(venue.isFeatured),
    ratingAvg: typeof venue.ratingAvg === "number" ? venue.ratingAvg : 0
  };
}

export function useShortlist() {
  const [saved, setSaved] = useState([]);
  const [compare, setCompare] = useState([]);

  const sync = useCallback(() => {
    setSaved(readStorage(SAVED_KEY));
    setCompare(readStorage(COMPARE_KEY));
  }, []);

  useEffect(() => {
    sync();
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener("storage", sync);
    };
  }, [sync]);

  const isSaved = useCallback(
    (slug) => saved.some((item) => item.slug === slug),
    [saved]
  );

  const isCompared = useCallback(
    (slug) => compare.some((item) => item.slug === slug),
    [compare]
  );

  const toggleSave = useCallback((venue) => {
    const summary = normalizeVenueSummary(venue);
    if (!summary?.slug) return;
    const current = readStorage(SAVED_KEY);
    const exists = current.some((item) => item.slug === summary.slug);
    const next = exists
      ? current.filter((item) => item.slug !== summary.slug)
      : [summary, ...current];
    writeStorage(SAVED_KEY, next);
  }, []);

  const toggleCompare = useCallback((venue) => {
    const summary = normalizeVenueSummary(venue);
    if (!summary?.slug) return { added: false, limitReached: false };
    const current = readStorage(COMPARE_KEY);
    const exists = current.some((item) => item.slug === summary.slug);
    if (exists) {
      writeStorage(
        COMPARE_KEY,
        current.filter((item) => item.slug !== summary.slug)
      );
      return { added: false, limitReached: false };
    }
    if (current.length >= MAX_COMPARE) {
      return { added: false, limitReached: true };
    }
    writeStorage(COMPARE_KEY, [...current, summary]);
    return { added: true, limitReached: false };
  }, []);

  const clearCompare = useCallback(() => {
    writeStorage(COMPARE_KEY, []);
  }, []);

  return {
    saved,
    compare,
    isSaved,
    isCompared,
    toggleSave,
    toggleCompare,
    clearCompare,
    maxCompare: MAX_COMPARE
  };
}
