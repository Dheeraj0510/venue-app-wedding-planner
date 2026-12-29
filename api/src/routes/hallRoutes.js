const express = require("express");
const hallController = require("../controllers/hallController");
const requireAuth = require("../middleware/auth");
const requireRole = require("../middleware/roleGuard");
const validate = require("../middleware/validate");
const asyncHandler = require("../utils/asyncHandler");
const { createHallSchema, updateHallSchema } = require("../validators/venueSchemas");

const router = express.Router({ mergeParams: true });

router.use(requireAuth, requireRole("owner"));

router.get("/", asyncHandler(hallController.listHalls));
router.post("/", validate(createHallSchema), asyncHandler(hallController.createHall));
router.patch("/:hallId", validate(updateHallSchema), asyncHandler(hallController.updateHall));
router.delete("/:hallId", asyncHandler(hallController.deleteHall));

module.exports = router;
