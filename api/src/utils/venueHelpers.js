const mongoose = require("mongoose");
const Venue = require("../models/Venue");
const Hall = require("../models/Hall");

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function slugifyPart(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function generateUniqueSlug(name, city, excludeVenueId) {
  const baseParts = [slugifyPart(name), slugifyPart(city)].filter(Boolean);
  const baseSlug = baseParts.join("-") || "venue";

  let candidate = baseSlug;
  let suffix = 2;
  const excludeFilter = excludeVenueId ? { _id: { $ne: excludeVenueId } } : {};

  while (await Venue.exists({ slug: candidate, ...excludeFilter })) {
    candidate = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  return candidate;
}

async function findOwnedVenue(venueId, ownerId) {
  if (!mongoose.isValidObjectId(venueId)) {
    throw httpError(404, "Venue not found.");
  }

  const venue = await Venue.findOne({ _id: venueId, owner: ownerId });
  if (!venue) {
    throw httpError(404, "Venue not found.");
  }

  return venue;
}

function ensureVenueEditable(venue) {
  if (!["draft", "rejected", "approved"].includes(venue.status)) {
    throw httpError(400, `Venues with status "${venue.status}" cannot be edited.`);
  }
}

async function computeVenuePriceMin(venueId, packages = []) {
  const halls = await Hall.find({ venue: venueId }).select("price").lean();
  const prices = [];

  for (const hall of halls) {
    if (typeof hall.price === "number" && Number.isFinite(hall.price) && hall.price >= 0) {
      prices.push(hall.price);
    }
  }

  for (const pkg of packages || []) {
    if (typeof pkg.price === "number" && Number.isFinite(pkg.price) && pkg.price >= 0) {
      prices.push(pkg.price);
    }
  }

  return prices.length > 0 ? Math.min(...prices) : undefined;
}

async function syncVenuePriceMin(venue) {
  venue.priceMin = await computeVenuePriceMin(venue._id, venue.packages);
  await venue.save();
  return venue;
}

function validateVenueForSubmission(venue, halls) {
  const missing = [];

  if (!venue.name || !venue.name.trim()) missing.push("venue name");
  if (!venue.category || !venue.category.trim()) missing.push("category");
  if (!venue.description || !venue.description.trim()) missing.push("description");
  if (!venue.address || !venue.address.trim()) missing.push("address");
  if (!venue.city || !venue.city.trim()) missing.push("city");
  if (!venue.state || !venue.state.trim()) missing.push("state");
  if (!venue.pincode || !/^\d{6}$/.test(venue.pincode)) missing.push("a valid 6-digit PIN code");

  const coords = venue.location?.coordinates;
  const hasValidCoords =
    Array.isArray(coords) &&
    coords.length === 2 &&
    Number.isFinite(coords[0]) &&
    coords[0] >= -180 &&
    coords[0] <= 180 &&
    Number.isFinite(coords[1]) &&
    coords[1] >= -90 &&
    coords[1] <= 90;
  if (!hasValidCoords) missing.push("valid coordinates");

  if (!halls || halls.length < 1) missing.push("at least one hall or lawn");

  const hasPhoto = Array.isArray(venue.media) && venue.media.some((item) => item.type === "image");
  if (!hasPhoto) missing.push("at least one photo");

  if (!venue.terms || !venue.terms.trim()) missing.push("terms and conditions");
  if (!Array.isArray(venue.suitableEvents) || venue.suitableEvents.length === 0) {
    missing.push("at least one event type");
  }

  if (missing.length > 0) {
    throw httpError(
      400,
      `Before submitting, please add: ${missing.join(", ")}.`
    );
  }
}

module.exports = {
  httpError,
  generateUniqueSlug,
  findOwnedVenue,
  ensureVenueEditable,
  computeVenuePriceMin,
  syncVenuePriceMin,
  validateVenueForSubmission
};
