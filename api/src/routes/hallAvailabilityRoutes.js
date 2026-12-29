const express = require("express");
const availabilityController = require("../controllers/availabilityController");
const requireAuth = require("../middleware/auth");
const requireRole = require("../middleware/roleGuard");
const validate = require("../middleware/validate");
const { validateQuery } = validate;
const asyncHandler = require("../utils/asyncHandler");
const { monthQuerySchema, updateAvailabilitySchema } = require("../validators/venueSchemas");

const router = express.Router();

router.use(requireAuth, requireRole("owner"));

router.get(
  "/:hallId/availability",
  validateQuery(monthQuerySchema),
  asyncHandler(availabilityController.getHallAvailability)
);

router.put(
  "/:hallId/availability",
  validate(updateAvailabilitySchema),
  asyncHandler(availabilityController.updateHallAvailability)
);

module.exports = router;
