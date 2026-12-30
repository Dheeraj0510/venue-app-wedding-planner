const express = require("express");
const eventTypeController = require("../controllers/eventTypeController");
const createRateLimiter = require("../middleware/rateLimit");
const validate = require("../middleware/validate");
const asyncHandler = require("../utils/asyncHandler");
const {
  eventTypeAreaQuerySchema,
  eventTypeVenuesQuerySchema
} = require("../validators/venueSchemas");

const router = express.Router();
const publicEventTypeLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  message: "Too many event type requests. Please pause a moment and try again."
});

router.get(
  "/",
  publicEventTypeLimiter,
  validate.validateQuery(eventTypeAreaQuerySchema),
  asyncHandler(eventTypeController.listPublicEventTypes)
);
router.get(
  "/:slug/venues",
  publicEventTypeLimiter,
  validate.validateQuery(eventTypeVenuesQuerySchema),
  asyncHandler(eventTypeController.listEventTypeVenues)
);

module.exports = router;
