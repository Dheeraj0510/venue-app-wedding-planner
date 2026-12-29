const { rateLimit } = require("express-rate-limit");

function createAuthRateLimit(windowMs, message) {
  return rateLimit({
    windowMs,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
    handler: (req, res, next, options) => {
      res.status(options.statusCode).json(options.message);
    }
  });
}

module.exports = {
  loginRateLimit: createAuthRateLimit(
    15 * 60 * 1000,
    "Too many login attempts. Please try again in 15 minutes."
  ),
  registrationRateLimit: createAuthRateLimit(
    60 * 60 * 1000,
    "Too many registration attempts. Please try again in 1 hour."
  )
};
