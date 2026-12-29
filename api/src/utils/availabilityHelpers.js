const AvailabilityBlock = require("../models/AvailabilityBlock");
const Hall = require("../models/Hall");
const { parseYmd, formatYmd } = require("./dateUtils");

/**
 * MongoDB filter matching only active blocks (expired "held" blocks count as available).
 */
function activeBlockFilter(now = new Date()) {
  return {
    $or: [
      { status: { $in: ["unavailable", "booked"] } },
      {
        status: "held",
        $or: [
          { expiresAt: { $exists: false } },
          { expiresAt: null },
          { expiresAt: { $gt: now } }
        ]
      }
    ]
  };
}

function isBlockActive(block, now = new Date()) {
  if (!block) return false;
  if (block.status === "unavailable" || block.status === "booked") {
    return true;
  }
  if (block.status === "held") {
    return !block.expiresAt || new Date(block.expiresAt).getTime() > now.getTime();
  }
  return false;
}

/**
 * Given a Set of active blocked slots ("full" | "day" | "evening") on a single hall for a date,
 * return whether the hall is free for the requested slot (or any slot if omitted).
 */
function isHallFreeForSlot(blockedSlotsSet, targetSlot) {
  const slots = blockedSlotsSet || new Set();
  const dayFree = !slots.has("full") && !slots.has("day");
  const eveningFree = !slots.has("full") && !slots.has("evening");

  if (targetSlot === "day") return dayFree;
  if (targetSlot === "evening") return eveningFree;
  if (targetSlot === "full") return dayFree && eveningFree;
  return dayFree || eveningFree;
}

/**
 * Summarize public day availability across all halls of a venue.
 */
function summarizeVenueDayAvailability(hallIds, slotsByHallMap) {
  if (!hallIds || hallIds.length === 0) {
    return {
      status: "unavailable",
      slots: { day: false, evening: false }
    };
  }

  let dayAvailable = false;
  let eveningAvailable = false;
  let anyBlocked = false;

  for (const hallId of hallIds) {
    const slots = slotsByHallMap.get(String(hallId));
    if (slots && slots.size > 0) {
      anyBlocked = true;
    }
    if (isHallFreeForSlot(slots, "day")) {
      dayAvailable = true;
    }
    if (isHallFreeForSlot(slots, "evening")) {
      eveningAvailable = true;
    }
  }

  let status = "available";
  if (!dayAvailable && !eveningAvailable) {
    status = "unavailable";
  } else if (anyBlocked) {
    status = "limited";
  }

  return {
    status,
    slots: { day: dayAvailable, evening: eveningAvailable }
  };
}

/**
 * Find venue ObjectIds where NO hall is free for the given YYYY-MM-DD date and optional slot.
 */
async function getBlockedVenueIdsForDate(dateStr, slot, now = new Date()) {
  const targetDate = parseYmd(dateStr);
  if (!targetDate) return [];

  // Match UTC midnight directly, plus full UTC day range for compatibility with any pre-existing test data.
  const dayEnd = new Date(targetDate.getTime() + 24 * 60 * 60 * 1000 - 1);

  const blocks = await AvailabilityBlock.find({
    date: { $gte: targetDate, $lte: dayEnd },
    ...activeBlockFilter(now)
  })
    .select("hall slot")
    .lean();

  if (blocks.length === 0) {
    return [];
  }

  const slotsByHall = new Map();
  for (const block of blocks) {
    const hallId = String(block.hall);
    if (!slotsByHall.has(hallId)) {
      slotsByHall.set(hallId, new Set());
    }
    slotsByHall.get(hallId).add(block.slot);
  }

  const blockedHallIds = [];
  for (const [hallId, slotsSet] of slotsByHall.entries()) {
    if (!isHallFreeForSlot(slotsSet, slot)) {
      blockedHallIds.push(hallId);
    }
  }

  if (blockedHallIds.length === 0) {
    return [];
  }

  const affectedVenueIds = await Hall.distinct("venue", { _id: { $in: blockedHallIds } });
  if (affectedVenueIds.length === 0) {
    return [];
  }

  const venueHalls = await Hall.find({ venue: { $in: affectedVenueIds } })
    .select("_id venue")
    .lean();

  const hallsByVenue = new Map();
  for (const hall of venueHalls) {
    const vId = String(hall.venue);
    if (!hallsByVenue.has(vId)) {
      hallsByVenue.set(vId, []);
    }
    hallsByVenue.get(vId).push(String(hall._id));
  }

  const excludedVenueIds = [];
  for (const venueObjectId of affectedVenueIds) {
    const hallIds = hallsByVenue.get(String(venueObjectId)) || [];
    const hasFreeHall = hallIds.some((hallId) =>
      isHallFreeForSlot(slotsByHall.get(hallId), slot)
    );
    if (hallIds.length > 0 && !hasFreeHall) {
      excludedVenueIds.push(venueObjectId);
    }
  }

  return excludedVenueIds;
}

/**
 * Summarize a venue's availability for every date in a parsed month object.
 */
async function getPublicMonthAvailability(venueId, monthInfo, now = new Date()) {
  const halls = await Hall.find({ venue: venueId }).select("_id").lean();
  const hallIds = halls.map((h) => h._id);

  const blocks =
    hallIds.length > 0
      ? await AvailabilityBlock.find({
          hall: { $in: hallIds },
          date: { $gte: monthInfo.startDate, $lte: monthInfo.endDate },
          ...activeBlockFilter(now)
        })
          .select("hall date slot")
          .lean()
      : [];

  const blocksByDate = new Map();
  for (const block of blocks) {
    const ymd = formatYmd(block.date);
    if (!blocksByDate.has(ymd)) {
      blocksByDate.set(ymd, new Map());
    }
    const hallMap = blocksByDate.get(ymd);
    const hallId = String(block.hall);
    if (!hallMap.has(hallId)) {
      hallMap.set(hallId, new Set());
    }
    hallMap.get(hallId).add(block.slot);
  }

  return monthInfo.dates.map((dateStr) => {
    const dayHallMap = blocksByDate.get(dateStr) || new Map();
    const summary = summarizeVenueDayAvailability(hallIds, dayHallMap);
    return {
      date: dateStr,
      ...summary
    };
  });
}

module.exports = {
  activeBlockFilter,
  isBlockActive,
  isHallFreeForSlot,
  summarizeVenueDayAvailability,
  getBlockedVenueIdsForDate,
  getPublicMonthAvailability
};
