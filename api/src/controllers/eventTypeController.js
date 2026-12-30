const EventType = require("../models/EventType");
const Venue = require("../models/Venue");
const { httpError } = require("../utils/venueHelpers");
const { buildApprovedSearchQuery, runGeoVenueSearch, runTextVenueSearch } = require("../utils/venueSearch");

function buildAreaPipeline(params, matchQuery) {
  const pipeline = [];
  if (params.lat !== undefined && params.lng !== undefined) {
    pipeline.push({
      $geoNear: {
        near: { type: "Point", coordinates: [params.lng, params.lat] },
        distanceField: "distanceMeters",
        maxDistance: params.radiusKm * 1000,
        spherical: true,
        key: "location",
        query: matchQuery
      }
    });
  } else {
    pipeline.push({ $match: matchQuery });
  }

  pipeline.push(
    {
      $project: {
        suitableEvents: {
          $setUnion: [{ $ifNull: ["$suitableEvents", []] }, []]
        }
      }
    },
    {
      $facet: {
        eventTypes: [
          { $unwind: "$suitableEvents" },
          { $group: { _id: "$suitableEvents", venueCount: { $sum: 1 } } }
        ],
        total: [{ $count: "count" }]
      }
    }
  );
  return pipeline;
}

async function listPublicEventTypes(req, res) {
  const params = req.query;
  const matchQuery = buildApprovedSearchQuery(params, []);
  const [eventTypes, [counts]] = await Promise.all([
    EventType.find({ active: true }).select("slug name icon").sort({ sortOrder: 1, name: 1 }).lean(),
    Venue.aggregate(buildAreaPipeline(params, matchQuery))
  ]);
  const countsBySlug = new Map(
    (counts?.eventTypes || []).map((item) => [item._id, item.venueCount])
  );

  return res.json({
    success: true,
    data: {
      eventTypes: eventTypes.map((eventType) => ({
        slug: eventType.slug,
        name: eventType.name,
        icon: eventType.icon,
        venueCount: countsBySlug.get(eventType.slug) || 0
      })),
      total: counts?.total?.[0]?.count || 0
    }
  });
}

async function listEventTypeVenues(req, res) {
  const slug = String(req.params.slug || "").toLowerCase().trim();
  const eventType = await EventType.findOne({ slug, active: true })
    .select("slug name icon")
    .lean();
  if (!eventType) {
    throw httpError(404, "Event type not found.");
  }

  const params = req.query;
  const matchQuery = buildApprovedSearchQuery(params, []);
  matchQuery.suitableEvents = slug;
  const hasCoords = params.lat !== undefined && params.lng !== undefined;
  const results = hasCoords
    ? await runGeoVenueSearch(params, matchQuery)
    : await runTextVenueSearch(params, matchQuery);

  return res.json({
    success: true,
    data: {
      ...results,
      eventType,
      venueCount: results.total
    }
  });
}

module.exports = { listPublicEventTypes, listEventTypeVenues };
