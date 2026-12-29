const express = require("express");
const venueController = require("../controllers/venueController");
const availabilityController = require("../controllers/availabilityController");
const uploadController = require("../controllers/uploadController");
const hallRoutes = require("./hallRoutes");
const requireAuth = require("../middleware/auth");
const requireRole = require("../middleware/roleGuard");
const validate = require("../middleware/validate");
const { validateQuery } = validate;
const createRateLimiter = require("../middleware/rateLimit");
const asyncHandler = require("../utils/asyncHandler");
const {
  createVenueSchema,
  updateVenueSchema,
  addMediaSchema,
  reorderMediaSchema,
  searchVenuesQuerySchema,
  publicVenueQuerySchema,
  monthQuerySchema
} = require("../validators/venueSchemas");

const router = express.Router();

const submitVenueLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many venue submission attempts. Please wait a few minutes and try again."
});

const publicSearchLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  message: "Too many search requests. Please pause a moment and try again."
});

// Public approved-venue endpoints (no auth)
router.get(
  "/search",
  publicSearchLimiter,
  validateQuery(searchVenuesQuerySchema),
  asyncHandler(venueController.searchVenues)
);
router.get("/public/cities", asyncHandler(venueController.listPublicCities));
router.get(
  "/public/:slug/availability",
  publicSearchLimiter,
  validateQuery(monthQuerySchema),
  asyncHandler(availabilityController.getPublicVenueAvailability)
);
router.get(
  "/public/:slug",
  validateQuery(publicVenueQuerySchema),
  asyncHandler(venueController.getPublicVenueBySlug)
);

// Owner-only venue management
router.get("/mine", requireAuth, requireRole("owner"), asyncHandler(venueController.listMyVenues));
router.get(
  "/mine/:id/availability",
  requireAuth,
  requireRole("owner"),
  validateQuery(monthQuerySchema),
  asyncHandler(availabilityController.getVenueAvailabilityOverview)
);
router.get("/mine/:id", requireAuth, requireRole("owner"), asyncHandler(venueController.getMyVenue));

router.post(
  "/",
  requireAuth,
  requireRole("owner"),
  validate(createVenueSchema),
  asyncHandler(venueController.createVenue)
);

router.patch(
  "/:id",
  requireAuth,
  requireRole("owner"),
  validate(updateVenueSchema),
  asyncHandler(venueController.updateVenue)
);

router.post(
  "/:id/submit",
  requireAuth,
  requireRole("owner"),
  submitVenueLimiter,
  asyncHandler(venueController.submitVenue)
);

// Owner-only media attachment & removal
router.post(
  "/:id/media",
  requireAuth,
  requireRole("owner"),
  validate(addMediaSchema),
  asyncHandler(uploadController.addVenueMedia)
);

router.patch(
  "/:id/media",
  requireAuth,
  requireRole("owner"),
  validate(reorderMediaSchema),
  asyncHandler(uploadController.updateVenueMedia)
);

router.delete(
  "/:id/media/:publicId(*)",
  requireAuth,
  requireRole("owner"),
  asyncHandler(uploadController.deleteVenueMedia)
);

// Owner-only hall management nested under venue
router.use("/:venueId/halls", hallRoutes);

module.exports = router;
