const mongoose = require("mongoose");
const Venue = require("../models/Venue");
const Hall = require("../models/Hall");
const User = require("../models/User");
const { toSafeUser } = require("../utils/authTokens");
const { httpError } = require("../utils/venueHelpers");
const { validateActiveEventTypes } = require("../utils/eventTypeHelpers");

async function listAdminVenues(req, res) {
  const { status } = req.query;
  const filter = status === "all" ? {} : { status };

  const venues = await Venue.find(filter)
    .populate("owner", "name email phone isVerified")
    .sort({ updatedAt: -1 })
    .lean();

  const venueIds = venues.map((venue) => venue._id);
  const halls = await Hall.find({ venue: { $in: venueIds } })
    .select("venue name type capacity price isAC")
    .lean();

  const hallsByVenue = new Map();
  for (const hall of halls) {
    const key = String(hall.venue);
    if (!hallsByVenue.has(key)) {
      hallsByVenue.set(key, []);
    }
    hallsByVenue.get(key).push(hall);
  }

  const enriched = venues.map((venue) => {
    const venueHalls = hallsByVenue.get(String(venue._id)) || [];
    return {
      ...venue,
      hallsCount: venueHalls.length,
      halls: venueHalls
    };
  });

  return res.json({ success: true, venues: enriched });
}

async function getAdminVenueDetail(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw httpError(404, "Venue not found.");
  }

  const venue = await Venue.findById(req.params.id)
    .populate("owner", "name email phone isVerified")
    .lean();

  if (!venue) {
    throw httpError(404, "Venue not found.");
  }

  const halls = await Hall.find({ venue: venue._id }).sort({ createdAt: 1 }).lean();
  return res.json({ success: true, venue, halls });
}

async function approveVenue(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw httpError(404, "Venue not found.");
  }

  const venue = await Venue.findById(req.params.id).populate("owner", "name email phone isVerified");
  if (!venue) {
    throw httpError(404, "Venue not found.");
  }

  if (venue.status !== "pending") {
    throw httpError(400, "Only pending venues can be approved.");
  }

  if (!venue.owner || !venue.owner.isVerified) {
    throw httpError(400, "Owner must be verified before approving this venue.");
  }

  await validateActiveEventTypes(venue.suitableEvents, { required: true });

  venue.status = "approved";
  venue.rejectionReason = undefined;
  await venue.save();

  return res.json({ success: true, venue });
}

async function rejectVenue(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw httpError(404, "Venue not found.");
  }

  const venue = await Venue.findById(req.params.id).populate("owner", "name email phone isVerified");
  if (!venue) {
    throw httpError(404, "Venue not found.");
  }

  if (venue.status !== "pending") {
    throw httpError(400, "Only pending venues can be rejected.");
  }

  venue.status = "rejected";
  venue.rejectionReason = req.body.reason;
  await venue.save();

  return res.json({ success: true, venue });
}

async function verifyOwner(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw httpError(404, "User not found.");
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    throw httpError(404, "User not found.");
  }

  if (user.role !== "owner") {
    throw httpError(400, "Only owner accounts can be verified.");
  }

  user.isVerified = req.body.isVerified;
  await user.save();

  return res.json({ success: true, user: toSafeUser(user) });
}

module.exports = {
  listAdminVenues,
  getAdminVenueDetail,
  approveVenue,
  rejectVenue,
  verifyOwner
};
