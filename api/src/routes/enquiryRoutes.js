const express = require("express");
const enquiryController = require("../controllers/enquiryController");
const requireAuth = require("../middleware/auth");
const requireRole = require("../middleware/roleGuard");
const validate = require("../middleware/validate");
const { validateQuery } = validate;
const createRateLimiter = require("../middleware/rateLimit");
const asyncHandler = require("../utils/asyncHandler");
const {
  createEnquirySchema,
  messageSchema,
  emptyBodySchema,
  customerEnquiriesQuerySchema
} = require("../validators/enquirySchemas");

const router = express.Router();
const messageRateLimit = createRateLimiter({
  windowMs: 60 * 1000,
  max: 10,
  message: "Too many messages. Please wait a moment before sending another.",
  keyGenerator: (req) => String(req.user._id)
});

router.use(requireAuth, requireRole("customer"));

router.post("/", validate(createEnquirySchema), asyncHandler(enquiryController.createEnquiry));
router.get(
  "/mine",
  validateQuery(customerEnquiriesQuerySchema),
  asyncHandler(enquiryController.listMine)
);
router.get("/mine/:id", asyncHandler(enquiryController.getMine));
router.post(
  "/:id/messages",
  messageRateLimit,
  validate(messageSchema),
  asyncHandler(enquiryController.addCustomerMessage)
);
router.patch(
  "/:id/close",
  validate(emptyBodySchema),
  asyncHandler(enquiryController.closeMine)
);
router.post(
  "/:id/read",
  validate(emptyBodySchema),
  asyncHandler(enquiryController.markMineRead)
);

module.exports = router;
