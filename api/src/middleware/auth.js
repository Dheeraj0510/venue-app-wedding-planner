const jwt = require("jsonwebtoken");
const User = require("../models/User");
const env = require("../config/env");

async function requireAuth(req, res, next) {
  const token = req.cookies.accessToken;
  if (!token) {
    const error = new Error("Authentication required.");
    error.status = 401;
    return next(error);
  }

  try {
    const payload = jwt.verify(token, env.ACCESS_TOKEN_SECRET);
    if (payload.type !== "access" || typeof payload.sub !== "string") {
      const error = new Error("Invalid access token.");
      error.status = 401;
      return next(error);
    }

    const user = await User.findById(payload.sub).select("+authVersion");
    if (!user || user.authVersion !== payload.version) {
      const error = new Error("Invalid or expired session.");
      error.status = 401;
      return next(error);
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      error.status = 401;
      error.message = "Invalid or expired session.";
    }
    return next(error);
  }
}

module.exports = requireAuth;
