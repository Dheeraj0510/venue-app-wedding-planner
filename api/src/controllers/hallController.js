const mongoose = require("mongoose");
const Hall = require("../models/Hall");
const {
  httpError,
  findOwnedVenue,
  ensureVenueEditable,
  syncVenuePriceMin
} = require("../utils/venueHelpers");

async function listHalls(req, res) {
  const venue = await findOwnedVenue(req.params.venueId, req.user._id);
  const halls = await Hall.find({ venue: venue._id }).sort({ createdAt: 1 }).lean();
  return res.json({ success: true, halls });
}

async function createHall(req, res) {
  const venue = await findOwnedVenue(req.params.venueId, req.user._id);
  ensureVenueEditable(venue);

  const hall = await Hall.create({
    venue: venue._id,
    ...req.body
  });

  if (venue.status === "approved") {
    venue.status = "pending";
  }
  await syncVenuePriceMin(venue);

  return res.status(201).json({ success: true, hall, venue });
}

async function updateHall(req, res) {
  const venue = await findOwnedVenue(req.params.venueId, req.user._id);
  ensureVenueEditable(venue);

  if (!mongoose.isValidObjectId(req.params.hallId)) {
    throw httpError(404, "Hall not found.");
  }

  const hall = await Hall.findOneAndUpdate(
    { _id: req.params.hallId, venue: venue._id },
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!hall) {
    throw httpError(404, "Hall not found.");
  }

  if (venue.status === "approved") {
    venue.status = "pending";
  }
  await syncVenuePriceMin(venue);

  return res.json({ success: true, hall, venue });
}

async function deleteHall(req, res) {
  const venue = await findOwnedVenue(req.params.venueId, req.user._id);
  ensureVenueEditable(venue);

  if (!mongoose.isValidObjectId(req.params.hallId)) {
    throw httpError(404, "Hall not found.");
  }

  const hall = await Hall.findOneAndDelete({ _id: req.params.hallId, venue: venue._id });
  if (!hall) {
    throw httpError(404, "Hall not found.");
  }

  if (venue.status === "approved") {
    venue.status = "pending";
  }
  await syncVenuePriceMin(venue);

  return res.json({ success: true, message: "Hall removed.", venue });
}

module.exports = {
  listHalls,
  createHall,
  updateHall,
  deleteHall
};
