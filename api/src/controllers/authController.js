const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const env = require("../config/env");
const {
  createAuthTokens,
  setAuthCookies,
  clearAuthCookies,
  toSafeUser
} = require("../utils/authTokens");

async function register(req, res) {
  const { name, email, password, phone, role } = req.body;
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const user = await User.create({ name, email, passwordHash, phone, role });
    const tokens = createAuthTokens(user);
    setAuthCookies(res, tokens);
    return res.status(201).json({ success: true, user: toSafeUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      error.status = 409;
      error.message = "An account with this email already exists.";
    }
    throw error;
  }
}

async function login(req, res) {
  const user = await User.findOne({ email: req.body.email }).select("+passwordHash +authVersion");
  if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) {
    const error = new Error("Email or password is incorrect.");
    error.status = 401;
    throw error;
  }

  const tokens = createAuthTokens(user);
  setAuthCookies(res, tokens);
  return res.json({ success: true, user: toSafeUser(user) });
}

async function refresh(req, res) {
  const token = req.cookies.refreshToken;
  if (!token) {
    const error = new Error("Refresh token is required.");
    error.status = 401;
    throw error;
  }

  let payload;
  try {
    payload = jwt.verify(token, env.REFRESH_TOKEN_SECRET);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      error.status = 401;
      error.message = "Invalid or expired refresh token.";
    }
    throw error;
  }
  if (payload.type !== "refresh" || typeof payload.sub !== "string") {
    const error = new Error("Invalid or expired refresh token.");
    error.status = 401;
    throw error;
  }

  const user = await User.findById(payload.sub).select("+authVersion");
  if (!user || user.authVersion !== payload.version) {
    const error = new Error("Invalid or expired refresh token.");
    error.status = 401;
    throw error;
  }

  const tokens = createAuthTokens(user);
  setAuthCookies(res, tokens);
  return res.json({ success: true, user: toSafeUser(user) });
}

async function logout(req, res) {
  const token = req.cookies.refreshToken;
  if (token) {
    let payload;
    try {
      payload = jwt.verify(token, env.REFRESH_TOKEN_SECRET);
    } catch (error) {
      if (!(error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError)) {
        throw error;
      }
    }

    if (payload && payload.type === "refresh" && typeof payload.sub === "string") {
      await User.updateOne(
        { _id: payload.sub, authVersion: payload.version },
        { $inc: { authVersion: 1 } }
      );
    }
  }

  clearAuthCookies(res);
  return res.json({ success: true, message: "Logged out successfully." });
}

function me(req, res) {
  return res.json({ success: true, user: toSafeUser(req.user) });
}

async function updateProfile(req, res) {
  const { name, phone } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { ...(name ? { name } : {}), ...(phone !== undefined ? { phone } : {}) } },
    { new: true, runValidators: true }
  );
  return res.json({ success: true, user: toSafeUser(user) });
}

module.exports = { register, login, refresh, logout, me, updateProfile };
