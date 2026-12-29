const express = require("express");
const adminController = require("../controllers/adminController");
const requireAuth = require("../middleware/auth");
const requireRole = require("../middleware/roleGuard");
const validate = require("../middleware/validate");
const { validateQuery } = validate;
const asyncHandler = require("../utils/asyncHandler");
const {
  adminVenuesQuerySchema,
  rejectVenueSchema,
  verifyUserSchema
} = require("../validators/venueSchemas");

const router = express.Router();

router.use(requireAuth, requireRole("admin"));

router.get("/venues", validateQuery(adminVenuesQuerySchema), asyncHandler(adminController.listAdminVenues));
router.get("/venues/:id", asyncHandler(adminController.getAdminVenueDetail));
router.patch("/venues/:id/approve", asyncHandler(adminController.approveVenue));
router.patch("/venues/:id/reject", validate(rejectVenueSchema), asyncHandler(adminController.rejectVenue));
router.patch("/users/:id/verify", validate(verifyUserSchema), asyncHandler(adminController.verifyOwner));

module.exports = router;
