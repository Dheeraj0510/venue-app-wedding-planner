const express = require("express");
const uploadController = require("../controllers/uploadController");
const requireAuth = require("../middleware/auth");
const requireRole = require("../middleware/roleGuard");
const { validateQuery } = require("../middleware/validate");
const createRateLimiter = require("../middleware/rateLimit");
const asyncHandler = require("../utils/asyncHandler");
const { uploadSignQuerySchema } = require("../validators/venueSchemas");

const router = express.Router();

const uploadSignLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: "Too many upload signature requests. Please wait a minute before uploading more files."
});

router.get(
  "/sign",
  requireAuth,
  requireRole("owner"),
  uploadSignLimiter,
  validateQuery(uploadSignQuerySchema),
  asyncHandler(uploadController.getUploadSignature)
);

module.exports = router;
