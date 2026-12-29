const mongoose = require("mongoose");
const AvailabilityBlock = require("../models/AvailabilityBlock");
const Hall = require("../models/Hall");
const Venue = require("../models/Venue");
const { httpError, findOwnedVenue } = require("../utils/venueHelpers");
const {
  parseYmd,
  formatYmd,
  getTodayIndiaYmd,
  getMaxBookingDateYmd,
  parseMonthParam
} = require("../utils/dateUtils");
const {
  activeBlockFilter,
  getPublicMonthAvailability
} = require("../utils/availabilityHelpers");

const hallLocks = new Map();

// Serialize concurrent writes per hall in-process so cross-slot ("full" vs "day") races cannot slip through.
async function withHallLock(hallId, task) {
  const key = String(hallId);
  const previous = hallLocks.get(key) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  const chained = previous.then(() => current);
  hallLocks.set(key, chained);

  await previous;
  try {
    return await task();
  } finally {
    release();
    if (hallLocks.get(key) === chained) {
      hallLocks.delete(key);
    }
  }
}

async function findOwnedHall(hallId, ownerId) {
  if (!mongoose.isValidObjectId(hallId)) {
    throw httpError(404, "Hall not found.");
  }

  const hall = await Hall.findById(hallId).lean();
  if (!hall) {
    throw httpError(404, "Hall not found.");
  }

  const venue = await Venue.findOne({ _id: hall.venue, owner: ownerId }).select("_id").lean();
  if (!venue) {
    throw httpError(404, "Hall not found.");
  }

  return hall;
}

function serializeOwnerBlock(block) {
  return {
    date: formatYmd(block.date),
    slot: block.slot,
    status: block.status,
    source: block.source || "owner",
    note: block.note || ""
  };
}

function isConflictingSlot(requestedSlot, existingSlot) {
  if (requestedSlot === existingSlot) return true;
  if (requestedSlot === "full" && (existingSlot === "day" || existingSlot === "evening")) {
    return true;
  }
  if (existingSlot === "full" && (requestedSlot === "day" || requestedSlot === "evening")) {
    return true;
  }
  return false;
}

async function getHallAvailability(req, res) {
  const hall = await findOwnedHall(req.params.hallId, req.user._id);
  const monthInfo = parseMonthParam(req.query.month);
  const now = new Date();

  const blocks = await AvailabilityBlock.find({
    hall: hall._id,
    date: { $gte: monthInfo.startDate, $lte: monthInfo.endDate },
    ...activeBlockFilter(now)
  })
    .sort({ date: 1, slot: 1 })
    .lean();

  return res.json({
    success: true,
    month: monthInfo.monthKey,
    hallId: String(hall._id),
    blocks: blocks.map(serializeOwnerBlock)
  });
}

async function getVenueAvailabilityOverview(req, res) {
  const venue = await findOwnedVenue(req.params.id, req.user._id);
  const monthInfo = parseMonthParam(req.query.month);
  const now = new Date();

  const halls = await Hall.find({ venue: venue._id })
    .sort({ createdAt: 1 })
    .select("name type capacity price isAC")
    .lean();

  const hallIds = halls.map((h) => h._id);
  const blocks =
    hallIds.length > 0
      ? await AvailabilityBlock.find({
          hall: { $in: hallIds },
          date: { $gte: monthInfo.startDate, $lte: monthInfo.endDate },
          ...activeBlockFilter(now)
        })
          .sort({ date: 1, slot: 1 })
          .lean()
      : [];

  const blocksByHall = new Map();
  for (const block of blocks) {
    const key = String(block.hall);
    if (!blocksByHall.has(key)) {
      blocksByHall.set(key, []);
    }
    blocksByHall.get(key).push(serializeOwnerBlock(block));
  }

  return res.json({
    success: true,
    month: monthInfo.monthKey,
    venueId: String(venue._id),
    halls: halls.map((hall) => ({
      id: String(hall._id),
      name: hall.name,
      type: hall.type,
      capacity: hall.capacity,
      price: hall.price,
      isAC: hall.isAC,
      blocks: blocksByHall.get(String(hall._id)) || []
    }))
  });
}

async function updateHallAvailability(req, res) {
  const hall = await findOwnedHall(req.params.hallId, req.user._id);
  const { dates, slot, status, note } = req.body;

  const uniqueDates = Array.from(new Set(dates)).sort();
  const now = new Date();
  const todayYmd = getTodayIndiaYmd(now);
  const maxYmd = getMaxBookingDateYmd(now);

  for (const dateStr of uniqueDates) {
    if (dateStr < todayYmd) {
      throw httpError(400, `Past date ${dateStr} cannot be modified.`);
    }
    if (dateStr > maxYmd) {
      throw httpError(400, `Date ${dateStr} is more than 18 months ahead (max ${maxYmd}).`);
    }
  }

  const utcDates = uniqueDates.map((d) => parseYmd(d));

  await withHallLock(hall._id, async () => {
    const lockNow = new Date();
    const activeBlocks = await AvailabilityBlock.find({
      hall: hall._id,
      date: { $in: utcDates },
      ...activeBlockFilter(lockNow)
    }).lean();

    const bookingConflicts = new Set();
    const slotConflicts = new Set();
    const ownerSameSlotDates = new Set();

    for (const block of activeBlocks) {
      const ymd = formatYmd(block.date);

      if (block.source === "booking" && isConflictingSlot(slot, block.slot)) {
        bookingConflicts.add(ymd);
        continue;
      }

      if (status !== "available") {
        if (
          (slot === "full" && (block.slot === "day" || block.slot === "evening")) ||
          ((slot === "day" || slot === "evening") && block.slot === "full")
        ) {
          slotConflicts.add(ymd);
        } else if (block.source === "owner" && block.slot === slot) {
          ownerSameSlotDates.add(ymd);
        }
      }
    }

    if (bookingConflicts.size > 0) {
      const conflictList = Array.from(bookingConflicts).sort();
      throw httpError(
        409,
        `Cannot modify dates with booking-sourced holds or bookings: ${conflictList.join(", ")}.`
      );
    }

    if (slotConflicts.size > 0) {
      const conflictList = Array.from(slotConflicts).sort();
      throw httpError(
        409,
        `Slot conflict on dates (${slot} conflicts with existing full or day/evening blocks): ${conflictList.join(", ")}.`
      );
    }

    if (status === "available") {
      await AvailabilityBlock.deleteMany({
        hall: hall._id,
        date: { $in: utcDates },
        slot,
        source: "owner"
      });
      return;
    }

    // Clear expired holds on target dates/slot so the unique index never collides with stale holds.
    await AvailabilityBlock.deleteMany({
      hall: hall._id,
      date: { $in: utcDates },
      slot,
      status: "held",
      expiresAt: { $lte: lockNow }
    });

    const docsToInsert = [];
    const datesToUpdate = [];

    for (let i = 0; i < uniqueDates.length; i += 1) {
      const ymd = uniqueDates[i];
      const utcDate = utcDates[i];
      if (ownerSameSlotDates.has(ymd)) {
        datesToUpdate.push(utcDate);
      } else {
        docsToInsert.push({
          hall: hall._id,
          date: utcDate,
          slot,
          status,
          source: "owner",
          ...(status === "booked" && note ? { note } : {})
        });
      }
    }

    let insertedDocs = [];
    if (docsToInsert.length > 0) {
      try {
        insertedDocs = await AvailabilityBlock.insertMany(docsToInsert, { ordered: true });
      } catch (err) {
        // Roll back partial batch inserts on duplicate key error for all-or-nothing atomicity.
        const insertedDates = docsToInsert.map((d) => d.date);
        await AvailabilityBlock.deleteMany({
          hall: hall._id,
          date: { $in: insertedDates },
          slot,
          source: "owner",
          _id: { $in: insertedDocs.map((d) => d._id) }
        }).catch(() => {});

        if (err.code === 11000 || err.name === "MongoBulkWriteError") {
          throw httpError(
            409,
            `Availability conflict detected on one or more dates (${uniqueDates.join(", ")}). Please refresh and try again.`
          );
        }
        throw err;
      }
    }

    if (datesToUpdate.length > 0) {
      try {
        const updateOp =
          status === "booked" && note
            ? { $set: { status, note } }
            : { $set: { status }, $unset: { note: "" } };

        await AvailabilityBlock.updateMany(
          { hall: hall._id, date: { $in: datesToUpdate }, slot, source: "owner" },
          updateOp
        );
      } catch (err) {
        if (insertedDocs.length > 0) {
          await AvailabilityBlock.deleteMany({
            _id: { $in: insertedDocs.map((d) => d._id) }
          }).catch(() => {});
        }
        throw err;
      }
    }
  });

  const blocks = await AvailabilityBlock.find({
    hall: hall._id,
    date: { $in: utcDates },
    ...activeBlockFilter(new Date())
  })
    .sort({ date: 1, slot: 1 })
    .lean();

  return res.json({
    success: true,
    hallId: String(hall._id),
    dates: uniqueDates,
    slot,
    status,
    blocks: blocks.map(serializeOwnerBlock)
  });
}

async function getPublicVenueAvailability(req, res) {
  const slug = String(req.params.slug || "").toLowerCase().trim();
  const venue = await Venue.findOne({ slug, status: "approved" }).select("_id").lean();
  if (!venue) {
    throw httpError(404, "Venue not found.");
  }

  const monthInfo = parseMonthParam(req.query.month);
  const days = await getPublicMonthAvailability(venue._id, monthInfo);

  return res.json({
    success: true,
    month: monthInfo.monthKey,
    days
  });
}

module.exports = {
  getHallAvailability,
  getVenueAvailabilityOverview,
  updateHallAvailability,
  getPublicVenueAvailability
};
