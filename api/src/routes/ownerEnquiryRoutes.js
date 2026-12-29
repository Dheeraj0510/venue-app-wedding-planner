const express = require("express");
const ownerEnquiryController = require("../controllers/ownerEnquiryController");
const requireAuth = require("../middleware/auth");
const requireRole = require("../middleware/roleGuard");
const validate = require("../middleware/validate");
const { validateQuery } = validate;
const createRateLimiter = require("../middleware/rateLimit");
const asyncHandler = require("../utils/asyncHandler");
const {
  messageSchema,
  emptyBodySchema,
  declineSchema,
  ownerEnquiriesQuerySchema
} = require("../validators/enquirySchemas");

const router = express.Router();
const messageRateLimit = createRateLimiter({
  windowMs: 60 * 1000,
  max: 10,
  message: "Too many messages. Please wait a moment before sending another.",
  keyGenerator: (req) => String(req.user._id)
});

router.use(requireAuth, requireRole("owner"));

router.get(
  "/",
  validateQuery(ownerEnquiriesQuerySchema),
  asyncHandler(ownerEnquiryController.listEnquiries)
);
router.get("/:id", asyncHandler(ownerEnquiryController.getEnquiry));
router.post(
  "/:id/messages",
  messageRateLimit,
  validate(messageSchema),
  asyncHandler(ownerEnquiryController.addOwnerMessage)
);
router.patch(
  "/:id/accept",
  validate(emptyBodySchema),
  asyncHandler(ownerEnquiryController.acceptEnquiry)
);
router.patch(
  "/:id/decline",
  validate(declineSchema),
  asyncHandler(ownerEnquiryController.declineEnquiry)
);
router.post(
  "/:id/read",
  validate(emptyBodySchema),
  asyncHandler(ownerEnquiryController.markEnquiryRead)
);

module.exports = router;
