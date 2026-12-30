const Venue = require("../models/Venue");
const Hall = require("../models/Hall");
const EventType = require("../models/EventType");
const {
  httpError,
  generateUniqueSlug,
  findOwnedVenue,
  ensureVenueEditable,
  computeVenuePriceMin,
  syncVenuePriceMin,
  validateVenueForSubmission
} = require("../utils/venueHelpers");
const {
  computeDistanceKm,
  getBlockedVenueIdsForDate,
  buildApprovedSearchQuery,
  runGeoVenueSearch,
  runTextVenueSearch
} = require("../utils/venueSearch");
const { validateActiveEventTypes } = require("../utils/eventTypeHelpers");

function extractCoordinates(body) {
  if (Array.isArray(body.coordinates)) {
    return body.coordinates;
  }
  if (Array.isArray(body.location?.coordinates)) {
    return body.location.coordinates;
  }
  return undefined;
}

function normalizeForCompare(value) {
  return JSON.stringify(value ?? null);
}

async function createVenue(req, res) {
  const {
    name,
    category,
    description,
    address,
    city,
    state,
    pincode,
    maxCapacity,
    amenities,
    suitableEvents,
    indoorOutdoor,
    packages,
    terms,
    cancellationPolicy
  } = req.body;

  const coordinates = extractCoordinates(req.body);
  const slug = await generateUniqueSlug(name, city);
  const priceMin = await computeVenuePriceMin(null, packages);
  if (suitableEvents !== undefined) {
    await validateActiveEventTypes(suitableEvents);
  }

  const venue = await Venue.create({
    owner: req.user._id,
    name,
    slug,
    category,
    description,
    address,
    city,
    state,
    pincode,
    location: coordinates ? { type: "Point", coordinates } : undefined,
    maxCapacity,
    amenities: amenities || [],
    suitableEvents: suitableEvents || [],
    indoorOutdoor,
    packages: packages || [],
    terms,
    cancellationPolicy,
    status: "draft",
    priceMin
  });

  return res.status(201).json({ success: true, venue, halls: [] });
}

async function listMyVenues(req, res) {
  const venues = await Venue.find({ owner: req.user._id }).sort({ updatedAt: -1 }).lean();
  const venueIds = venues.map((venue) => venue._id);

  const halls = await Hall.find({ venue: { $in: venueIds } })
    .select("venue name type capacity price isAC")
    .lean();
  const eventSlugs = [...new Set(venues.flatMap((venue) => venue.suitableEvents || []))];
  const eventTypes = await EventType.find({ slug: { $in: eventSlugs } })
    .select("name slug icon")
    .lean();
  const eventTypesBySlug = new Map(eventTypes.map((eventType) => [eventType.slug, eventType]));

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
      suitableEventTypes: (venue.suitableEvents || [])
        .map((slug) => {
          const eventType = eventTypesBySlug.get(slug);
          return eventType
            ? { slug: eventType.slug, name: eventType.name, icon: eventType.icon }
            : null;
        })
        .filter(Boolean),
      hallsCount: venueHalls.length,
      halls: venueHalls
    };
  });

  return res.json({ success: true, venues: enriched });
}

async function getMyVenue(req, res) {
  const venue = await findOwnedVenue(req.params.id, req.user._id);
  const halls = await Hall.find({ venue: venue._id }).sort({ createdAt: 1 }).lean();
  return res.json({ success: true, venue, halls });
}

async function updateVenue(req, res) {
  const venue = await findOwnedVenue(req.params.id, req.user._id);
  ensureVenueEditable(venue);

  const coordinates = extractCoordinates(req.body);
  const updatableFields = [
    "name",
    "category",
    "description",
    "address",
    "city",
    "state",
    "pincode",
    "maxCapacity",
    "amenities",
    "suitableEvents",
    "indoorOutdoor",
    "packages",
    "terms",
    "cancellationPolicy"
  ];

  let coreChanged = false;
  const previousName = venue.name;
  const previousCity = venue.city;

  for (const field of updatableFields) {
    if (Object.prototype.hasOwnProperty.call(req.body, field) && req.body[field] !== undefined) {
      if (normalizeForCompare(venue[field]) !== normalizeForCompare(req.body[field])) {
        coreChanged = true;
      }
      venue[field] = req.body[field];
    }
  }

  if (Object.prototype.hasOwnProperty.call(req.body, "suitableEvents")) {
    await validateActiveEventTypes(req.body.suitableEvents);
  }

  if (coordinates) {
    if (normalizeForCompare(venue.location?.coordinates) !== normalizeForCompare(coordinates)) {
      coreChanged = true;
    }
    venue.location = { type: "Point", coordinates };
  }

  // Keep approved public slugs stable; regenerate slug on drafts/rejected listings when name or city changes.
  if (
    venue.status !== "approved" &&
    (venue.name !== previousName || venue.city !== previousCity)
  ) {
    venue.slug = await generateUniqueSlug(venue.name, venue.city, venue._id);
  }

  // Editing an approved venue's core fields returns it to pending moderation.
  if (venue.status === "approved" && coreChanged) {
    venue.status = "pending";
  }

  await syncVenuePriceMin(venue);
  const halls = await Hall.find({ venue: venue._id }).sort({ createdAt: 1 }).lean();

  return res.json({ success: true, venue, halls });
}

async function submitVenue(req, res) {
  const venue = await findOwnedVenue(req.params.id, req.user._id);
  if (!["draft", "rejected"].includes(venue.status)) {
    throw httpError(400, "Only draft or rejected venues can be submitted for approval.");
  }

  const halls = await Hall.find({ venue: venue._id }).sort({ createdAt: 1 });
  await validateActiveEventTypes(venue.suitableEvents, { required: true });
  validateVenueForSubmission(venue, halls);

  venue.status = "pending";
  venue.rejectionReason = undefined;
  await syncVenuePriceMin(venue);

  return res.json({ success: true, venue, halls });
}

async function searchVenues(req, res) {
  const params = req.query;
  if (params.eventType?.length) {
    const activeEventTypes = await EventType.find({
      slug: { $in: params.eventType },
      active: true
    })
      .select("slug")
      .lean();
    if (activeEventTypes.length !== params.eventType.length) {
      throw httpError(400, "eventType must contain only active event type slugs.");
    }
  }
  const excludedVenueIds = params.date
    ? await getBlockedVenueIdsForDate(params.date, params.slot)
    : [];
  const matchQuery = buildApprovedSearchQuery(params, excludedVenueIds);
  if (params.eventType?.length) {
    matchQuery.suitableEvents = { $in: params.eventType };
  }

  const hasCoords = params.lat !== undefined && params.lng !== undefined;
  const data = hasCoords
    ? await runGeoVenueSearch(params, matchQuery)
    : await runTextVenueSearch(params, matchQuery);

  return res.json({ success: true, data });
}

async function listPublicCities(req, res) {
  const cities = await Venue.aggregate([
    { $match: { status: "approved", city: { $exists: true, $ne: "" } } },
    { $group: { _id: "$city", count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $project: { _id: 0, city: "$_id", count: 1 } }
  ]);

  return res.json({ success: true, cities });
}

async function getPublicVenueBySlug(req, res) {
  const slug = String(req.params.slug || "").toLowerCase().trim();
  if (!slug) {
    throw httpError(404, "Venue not found.");
  }

  const venue = await Venue.findOne({ slug, status: "approved" })
    .populate("owner", "name isVerified")
    .lean();

  if (!venue) {
    throw httpError(404, "Venue not found.");
  }

  const { lat, lng } = req.query;
  const distanceKm =
    lat !== undefined && lng !== undefined
      ? computeDistanceKm(lat, lng, venue.location?.coordinates)
      : null;

  const halls = await Hall.find({ venue: venue._id }).sort({ price: 1, capacity: 1 }).lean();
  const eventTypes = await EventType.find({ slug: { $in: venue.suitableEvents || [] } })
    .select("name slug icon")
    .lean();
  const eventTypesBySlug = new Map(eventTypes.map((eventType) => [eventType.slug, eventType]));
  return res.json({
    success: true,
    venue: {
      ...venue,
      suitableEvents: (venue.suitableEvents || [])
        .map((eventSlug) => {
          const eventType = eventTypesBySlug.get(eventSlug);
          return eventType
            ? { slug: eventType.slug, name: eventType.name, icon: eventType.icon }
            : null;
        })
        .filter(Boolean),
      distanceKm
    },
    halls,
    distanceKm
  });
}

module.exports = {
  createVenue,
  listMyVenues,
  getMyVenue,
  updateVenue,
  submitVenue,
  searchVenues,
  listPublicCities,
  getPublicVenueBySlug
};
