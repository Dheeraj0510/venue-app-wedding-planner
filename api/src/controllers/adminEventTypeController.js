const EventType = require("../models/EventType");
const Venue = require("../models/Venue");
const { httpError } = require("../utils/venueHelpers");

function eventTypeSlug(req) {
  const slug = String(req.params.slug || "").trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug === "other") {
    throw httpError(404, "Event type not found.");
  }
  return slug;
}

async function listEventTypes(req, res) {
  const [eventTypes, venueCounts] = await Promise.all([
    EventType.find().sort({ sortOrder: 1, name: 1 }).lean(),
    Venue.aggregate([
      { $match: { status: "approved", suitableEvents: { $exists: true, $ne: [] } } },
      {
        $project: {
          suitableEvents: {
            $setUnion: [{ $ifNull: ["$suitableEvents", []] }, []]
          }
        }
      },
      { $unwind: "$suitableEvents" },
      { $group: { _id: "$suitableEvents", venueCount: { $sum: 1 } } }
    ])
  ]);
  const countsBySlug = new Map(venueCounts.map((item) => [item._id, item.venueCount]));
  return res.json({
    success: true,
    eventTypes: eventTypes.map((eventType) => ({
      ...eventType,
      venueCount: countsBySlug.get(eventType.slug) || 0
    }))
  });
}

async function createEventType(req, res) {
  const exists = await EventType.exists({ slug: req.body.slug });
  if (exists) {
    throw httpError(409, "An event type with that slug already exists.");
  }
  const eventType = await EventType.create({ ...req.body, active: true });
  return res.status(201).json({ success: true, eventType });
}

async function updateEventType(req, res) {
  const eventType = await EventType.findOneAndUpdate(
    { slug: eventTypeSlug(req) },
    { $set: req.body },
    { returnDocument: "after", runValidators: true }
  );
  if (!eventType) {
    throw httpError(404, "Event type not found.");
  }
  return res.json({ success: true, eventType });
}

async function deleteEventType(req, res) {
  const slug = eventTypeSlug(req);
  const eventType = await EventType.findOne({ slug });
  if (!eventType) {
    throw httpError(404, "Event type not found.");
  }

  const venuesUsingType = await Venue.countDocuments({ suitableEvents: slug });
  if (venuesUsingType > 0) {
    throw httpError(409, "This event type is used by venues. Hide it instead of deleting it.");
  }

  await eventType.deleteOne();
  return res.json({ success: true });
}

module.exports = { listEventTypes, createEventType, updateEventType, deleteEventType };
