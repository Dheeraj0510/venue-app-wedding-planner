const Enquiry = require("../models/Enquiry");
const Hall = require("../models/Hall");
const Venue = require("../models/Venue");
const EventType = require("../models/EventType");
const AvailabilityBlock = require("../models/AvailabilityBlock");
const { httpError } = require("../utils/venueHelpers");
const { activeBlockFilter, isHallFreeForSlot } = require("../utils/availabilityHelpers");
const { formatYmd, getMaxBookingDateYmd, getTodayIndiaYmd, parseYmd } = require("../utils/dateUtils");
const {
  containsContactDetails,
  enquiryPopulate,
  findCustomerEnquiry,
  shapeEnquiry,
  transitionEnquiry
} = require("../utils/enquiryHelpers");
const expireStaleEnquiries = require("../utils/enquiryExpiry");

const customerLocks = new Map();
const ACTIVE_MESSAGE_STATUSES = ["new", "contacted", "accepted"];

async function withCustomerLock(customerId, task) {
  const key = String(customerId);
  const previous = customerLocks.get(key) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  const chained = previous.then(() => current);
  customerLocks.set(key, chained);

  await previous;
  try {
    return await task();
  } finally {
    release();
    if (customerLocks.get(key) === chained) {
      customerLocks.delete(key);
    }
  }
}

function getIndiaDayBounds(now) {
  const indiaMidnightUtc = parseYmd(getTodayIndiaYmd(now));
  const start = new Date(indiaMidnightUtc.getTime() - 330 * 60 * 1000);
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

async function isDateAvailable(venueId, requestedHallId, date, slot) {
  const halls = requestedHallId
    ? await Hall.find({ _id: requestedHallId, venue: venueId }).select("_id").lean()
    : await Hall.find({ venue: venueId }).select("_id").lean();

  if (halls.length === 0) {
    return false;
  }

  const start = parseYmd(formatYmd(date));
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
  const blocks = await AvailabilityBlock.find({
    hall: { $in: halls.map((hall) => hall._id) },
    date: { $gte: start, $lte: end },
    ...activeBlockFilter(new Date())
  })
    .select("hall slot")
    .lean();

  const blockedSlotsByHall = new Map();
  for (const block of blocks) {
    const hallKey = String(block.hall);
    if (!blockedSlotsByHall.has(hallKey)) {
      blockedSlotsByHall.set(hallKey, new Set());
    }
    blockedSlotsByHall.get(hallKey).add(block.slot);
  }

  return halls.some((hall) =>
    isHallFreeForSlot(blockedSlotsByHall.get(String(hall._id)), slot)
  );
}

async function populateEnquiry(enquiry) {
  await enquiry.populate(enquiryPopulate);
  return enquiry;
}

function pagination(page, limit, total) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

async function createEnquiry(req, res) {
  const { venueId, hallId, eventDate, slot, guestCount, eventType, budget, message } = req.body;
  if (
    eventType !== "other" &&
    !(await EventType.exists({ slug: eventType, active: true }))
  ) {
    throw httpError(400, "eventType must be an active event type slug.");
  }
  const requestedDate = parseYmd(eventDate);
  const today = getTodayIndiaYmd();
  const maxDate = getMaxBookingDateYmd();

  if (eventDate < today) {
    throw httpError(400, "eventDate cannot be in the past.");
  }
  if (eventDate > maxDate) {
    throw httpError(400, "eventDate cannot be more than 18 months ahead.");
  }

  const venue = await Venue.findOne({ _id: venueId, status: "approved" })
    .select("name maxCapacity")
    .lean();
  if (!venue) {
    throw httpError(404, "Approved venue not found.");
  }

  let hall = null;
  let capacity = venue.maxCapacity;
  if (hallId) {
    hall = await Hall.findOne({ _id: hallId, venue: venue._id }).select("capacity").lean();
    if (!hall) {
      throw httpError(404, "Hall not found for this venue.");
    }
    capacity = hall.capacity;
  }
  if (!Number.isFinite(capacity)) {
    throw httpError(400, "This venue does not have a guest capacity configured.");
  }
  if (guestCount > capacity) {
    throw httpError(400, `guestCount cannot exceed this venue's capacity of ${capacity}.`);
  }

  if (!(await isDateAvailable(venue._id, hall?._id, requestedDate, slot))) {
    throw httpError(409, "That date and slot are no longer available.");
  }

  const now = new Date();
  const { start, end } = getIndiaDayBounds(now);
  const initialMessage = {
    sender: "customer",
    senderUser: req.user._id,
    text: message,
    flagged: containsContactDetails(message),
    createdAt: now
  };

  const enquiry = await withCustomerLock(req.user._id, async () => {
    const duplicate = await Enquiry.exists({
      customer: req.user._id,
      venue: venue._id,
      eventDate: requestedDate,
      status: { $in: ["new", "contacted"] }
    });
    if (duplicate) {
      throw httpError(409, "You already have an open enquiry for this venue and date.");
    }

    const todayCount = await Enquiry.countDocuments({
      customer: req.user._id,
      createdAt: { $gte: start, $lt: end }
    });
    if (todayCount >= 10) {
      throw httpError(429, "You can create at most 10 enquiries per day.");
    }

    return Enquiry.create({
      customer: req.user._id,
      venue: venue._id,
      ...(hall ? { hall: hall._id } : {}),
      eventDate: requestedDate,
      slot,
      guestCount,
      eventType,
      ...(budget !== undefined ? { budget } : {}),
      message,
      status: "new",
      messages: [initialMessage],
      lastMessageAt: now,
      customerUnread: 0,
      ownerUnread: 1
    });
  });

  await populateEnquiry(enquiry);
  return res.status(201).json({
    success: true,
    enquiry: shapeEnquiry(enquiry, "customer", { includeMessages: true })
  });
}

async function listMine(req, res) {
  // Lazy expiry keeps reads current until a real scheduler is added in a later phase.
  await expireStaleEnquiries();
  const { status, page, limit } = req.query;
  const filter = { customer: req.user._id, ...(status ? { status } : {}) };
  const [enquiries, total] = await Promise.all([
    Enquiry.find(filter)
      .select("-messages.text -messages.senderUser -messages.createdAt")
      .populate(enquiryPopulate)
      .sort({ lastMessageAt: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Enquiry.countDocuments(filter)
  ]);

  return res.json({
    success: true,
    enquiries: enquiries.map((enquiry) => shapeEnquiry(enquiry, "customer")),
    pagination: pagination(page, limit, total)
  });
}

async function getMine(req, res) {
  const enquiry = await findCustomerEnquiry(req.params.id, req.user._id);
  await populateEnquiry(enquiry);
  return res.json({
    success: true,
    enquiry: shapeEnquiry(enquiry, "customer", { includeMessages: true })
  });
}

async function addCustomerMessage(req, res) {
  const enquiry = await findCustomerEnquiry(req.params.id, req.user._id);
  if (!ACTIVE_MESSAGE_STATUSES.includes(enquiry.status)) {
    throw httpError(409, "Messages are closed for this enquiry.");
  }

  const now = new Date();
  const updated = await Enquiry.findOneAndUpdate(
    {
      _id: enquiry._id,
      customer: req.user._id,
      status: { $in: ACTIVE_MESSAGE_STATUSES }
    },
    {
      $push: {
        messages: {
          sender: "customer",
          senderUser: req.user._id,
          text: req.body.text,
          flagged: containsContactDetails(req.body.text),
          createdAt: now
        }
      },
      $set: { lastMessageAt: now },
      $inc: { ownerUnread: 1 }
    },
    { returnDocument: "after" }
  );
  if (!updated) {
    throw httpError(409, "Messages are closed for this enquiry.");
  }

  await populateEnquiry(updated);
  return res.json({
    success: true,
    enquiry: shapeEnquiry(updated, "customer", { includeMessages: true })
  });
}

async function closeMine(req, res) {
  const enquiry = await findCustomerEnquiry(req.params.id, req.user._id);
  const previousStatus = enquiry.status;
  transitionEnquiry(enquiry, "closed");

  const updated = await Enquiry.findOneAndUpdate(
    { _id: enquiry._id, customer: req.user._id, status: previousStatus },
    { $set: { status: "closed" } },
    { returnDocument: "after" }
  );
  if (!updated) {
    throw httpError(409, "This enquiry has already changed.");
  }

  await populateEnquiry(updated);
  return res.json({
    success: true,
    enquiry: shapeEnquiry(updated, "customer", { includeMessages: true })
  });
}

async function markMineRead(req, res) {
  const updated = await Enquiry.findOneAndUpdate(
    { _id: req.params.id, customer: req.user._id },
    { $set: { customerUnread: 0 } },
    { returnDocument: "after" }
  );
  if (!updated) {
    throw httpError(404, "Enquiry not found.");
  }

  await populateEnquiry(updated);
  return res.json({
    success: true,
    enquiry: shapeEnquiry(updated, "customer", { includeMessages: true })
  });
}

module.exports = {
  createEnquiry,
  listMine,
  getMine,
  addCustomerMessage,
  closeMine,
  markMineRead
};
