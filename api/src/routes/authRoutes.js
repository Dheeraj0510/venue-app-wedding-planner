const express = require("express");
const { z } = require("zod");
const authController = require("../controllers/authController");
const requireAuth = require("../middleware/auth");
const { loginRateLimit, registrationRateLimit } = require("../middleware/authRateLimits");
const validate = require("../middleware/validate");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
const emptyBody = z.object({}).strict();
const registerBody = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(8).refine((password) => Buffer.byteLength(password, "utf8") <= 72, {
    message: "Password must be no more than 72 bytes."
  }),
  phone: z.string().trim().max(30).optional(),
  role: z.enum(["customer", "owner"]).default("customer")
}).strict();

const updateProfileBody = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  phone: z.string().trim().max(30).optional()
}).strict().refine((data) => data.name !== undefined || data.phone !== undefined, {
  message: "At least one field (name or phone) must be provided."
});
const loginBody = z.object({
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(72).refine((password) => Buffer.byteLength(password, "utf8") <= 72, {
    message: "Password must be no more than 72 bytes."
  })
}).strict();

router.post("/register", registrationRateLimit, validate(registerBody), asyncHandler(authController.register));
router.post("/login", loginRateLimit, validate(loginBody), asyncHandler(authController.login));
router.post("/logout", validate(emptyBody), asyncHandler(authController.logout));
router.post("/refresh", validate(emptyBody), asyncHandler(authController.refresh));
router.get("/me", requireAuth, asyncHandler(authController.me));
router.patch("/me", requireAuth, validate(updateProfileBody), asyncHandler(authController.updateProfile));

module.exports = router;
