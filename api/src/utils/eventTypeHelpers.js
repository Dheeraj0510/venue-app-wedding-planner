const EventType = require("../models/EventType");
const { httpError } = require("./venueHelpers");

async function validateActiveEventTypes(slugs, { required = false } = {}) {
  if (!Array.isArray(slugs) || slugs.length === 0) {
    if (required) throw httpError(400, "Select at least one active event type before submitting.");
    return [];
  }

  if (new Set(slugs).size !== slugs.length) {
    throw httpError(400, "Event types must not be repeated.");
  }

  const activeEventTypes = await EventType.find({ slug: { $in: slugs }, active: true })
    .select("slug")
    .lean();
  if (activeEventTypes.length !== slugs.length) {
    throw httpError(400, "Select only active event types.");
  }

  return activeEventTypes;
}

module.exports = { validateActiveEventTypes };
