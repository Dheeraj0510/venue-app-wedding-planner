const mongoose = require("mongoose");
const Enquiry = require("../models/Enquiry");
const Venue = require("../models/Venue");
const Hall = require("../models/Hall");
const AvailabilityBlock = require("../models/AvailabilityBlock");
const { httpError } = require("../utils/venueHelpers");
const { activeBlockFilter, isHallFreeForSlot } = require("../utils/availabilityHelpers");
const { formatYmd, parseYmd } = require("../utils/dateUtils");
const {
  containsContactDetails,
  enquiryPopulate,
  shapeEnquiry,
  transitionEnquiry
} = require("../utils/enquiryHelpers");
const expireStaleEnquiries = require("../utils/enquiryExpiry");

const ACTIVE_MESSAGE_STATUSES = ["new", "contacted", "accepted"];
const STATUS_VALUES = ["new", "contacted", "accepted", "declined", "closed", "expired"];

async function ownedVenueIds(ownerId) {
  return Venue.distinct("_id", { owner: ownerId });
}

async function findOwnedEnquiry(enquiryId, ownerId) {
  if (!mongoose.isValidObjectId(enquiryId)) {
    throw httpError(404, "Enquiry not found.");
  }

  const venueIds = await ownedVenueIds(ownerId);
  if (venueIds.length === 0) {
    throw httpError(404, "Enquiry not found.");
  }

  const enquiry = await Enquiry.findOne({
    _id: enquiryId,
    venue: { $in: venueIds }
  });
  if (!enquiry) {
    throw httpError(404, "Enquiry not found.");
  }
  return enquiry;
}

async function populateEnquiry(enquiry) {
  await enquiry.populate(enquiryPopulate);
  return enquiry;
}

async function shapeOwnerEnquiry(enquiry) {
  await populateEnquiry(enquiry);
  return shapeEnquiry(enquiry, "owner", {
    includeMessages: true,
    dateAvailable: await isDateStillAvailable(enquiry)
  });
}

async function isDateStillAvailable(enquiry) {
  if (!enquiry.venue) return false;
  const date = parseYmd(formatYmd(enquiry.eventDate));
  const end = new Date(date.getTime() + 24 * 60 * 60 * 1000 - 1);
  const hallIds = enquiry.hall
    ? [enquiry.hall._id || enquiry.hall]
    : (await Hall.find({ venue: enquiry.venue._id || enquiry.venue }).select("_id").lean()).map(
        (hall) => hall._id
      );
  if (hallIds.length === 0) return false;

  const blocks = await AvailabilityBlock.find({
    hall: { $in: hallIds },
    date: { $gte: date, $lte: end },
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

  return hallIds.some((hallId) =>
    isHallFreeForSlot(blockedSlotsByHall.get(String(hallId)), enquiry.slot)
  );
}

function pagination(page, limit, total) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

async function listEnquiries(req, res) {
  // Lazy expiry keeps reads current until a real scheduler is added in a later phase.
  await expireStaleEnquiries();
  const { venueId, status, page, limit } = req.query;
  let venueIds = await ownedVenueIds(req.user._id);

  if (venueId) {
    const venue = await Venue.findOne({ _id: venueId, owner: req.user._id }).select("_id").lean();
    if (!venue) {
      throw httpError(404, "Venue not found.");
    }
    venueIds = [venue._id];
  }

  const baseFilter = { venue: { $in: venueIds } };
  const listFilter = { ...baseFilter, ...(status ? { status } : {}) };
  const [enquiries, total, groupedCounts] = await Promise.all([
    Enquiry.find(listFilter)
      .select("-messages.text -messages.senderUser -messages.createdAt")
      .populate(enquiryPopulate)
      .sort({ lastMessageAt: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Enquiry.countDocuments(listFilter),
    Enquiry.aggregate([
      { $match: baseFilter },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          unread: { $sum: { $ifNull: ["$ownerUnread", 0] } }
        }
      }
    ])
  ]);

  const counts = Object.fromEntries(STATUS_VALUES.map((value) => [value, 0]));
  let totalUnread = 0;
  for (const group of groupedCounts) {
    counts[group._id] = group.count;
    totalUnread += group.unread;
  }

  return res.json({
    success: true,
    enquiries: enquiries.map((enquiry) => shapeEnquiry(enquiry, "owner")),
    counts,
    totalUnread,
    pagination: pagination(page, limit, total)
  });
}

async function getEnquiry(req, res) {
  const enquiry = await findOwnedEnquiry(req.params.id, req.user._id);
  return res.json({
    success: true,
    enquiry: await shapeOwnerEnquiry(enquiry)
  });
}

async function addOwnerMessage(req, res) {
  const enquiry = await findOwnedEnquiry(req.params.id, req.user._id);
  if (!ACTIVE_MESSAGE_STATUSES.includes(enquiry.status)) {
    throw httpError(409, "Messages are closed for this enquiry.");
  }

  const previousStatus = enquiry.status;
  const nextStatus = previousStatus === "new" ? "contacted" : previousStatus;
  if (nextStatus !== previousStatus) {
    transitionEnquiry(enquiry, nextStatus);
  }

  const now = new Date();
  const updated = await Enquiry.findOneAndUpdate(
    {
      _id: enquiry._id,
      venue: enquiry.venue,
      status: { $in: ACTIVE_MESSAGE_STATUSES }
    },
    {
      $push: {
        messages: {
          sender: "owner",
          senderUser: req.user._id,
          text: req.body.text,
          flagged: containsContactDetails(req.body.text),
          createdAt: now
        }
      },
      $set: {
        lastMessageAt: now,
        ...(nextStatus !== previousStatus ? { status: nextStatus } : {})
      },
      $inc: { customerUnread: 1 }
    },
    { returnDocument: "after" }
  );
  if (!updated) {
    throw httpError(409, "Messages are closed for this enquiry.");
  }

  return res.json({
    success: true,
    enquiry: await shapeOwnerEnquiry(updated)
  });
}

async function changeStatus(req, res, nextStatus) {
  const enquiry = await findOwnedEnquiry(req.params.id, req.user._id);
  const previousStatus = enquiry.status;
  transitionEnquiry(enquiry, nextStatus);

  const update = { $set: { status: nextStatus } };
  if (nextStatus === "declined" && req.body.reason) {
    update.$set.declineReason = req.body.reason;
  } else if (nextStatus === "declined") {
    update.$unset = { declineReason: "" };
  }

  const updated = await Enquiry.findOneAndUpdate(
    { _id: enquiry._id, venue: enquiry.venue, status: previousStatus },
    update,
    { returnDocument: "after" }
  );
  if (!updated) {
    throw httpError(409, "This enquiry has already changed.");
  }

  return res.json({
    success: true,
    enquiry: await shapeOwnerEnquiry(updated)
  });
}

async function acceptEnquiry(req, res) {
  // TODO (Phase 2): create a held availability block at quotation time. Accepting does not reserve the date.
  return changeStatus(req, res, "accepted");
}

async function declineEnquiry(req, res) {
  return changeStatus(req, res, "declined");
}

async function markEnquiryRead(req, res) {
  const enquiry = await findOwnedEnquiry(req.params.id, req.user._id);
  const updated = await Enquiry.findOneAndUpdate(
    { _id: enquiry._id, venue: enquiry.venue },
    { $set: { ownerUnread: 0 } },
    { returnDocument: "after" }
  );
  if (!updated) {
    throw httpError(404, "Enquiry not found.");
  }
  return res.json({
    success: true,
    enquiry: await shapeOwnerEnquiry(updated)
  });
}

module.exports = {
  listEnquiries,
  getEnquiry,
  addOwnerMessage,
  acceptEnquiry,
  declineEnquiry,
  markEnquiryRead
};
