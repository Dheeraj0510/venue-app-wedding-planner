const jwt = require("jsonwebtoken");
const env = require("../config/env");

const ACCESS_TOKEN_MAX_AGE = 15 * 60 * 1000;
const REFRESH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function createAuthTokens(user) {
  const claims = { version: user.authVersion };
  return {
    accessToken: jwt.sign({ ...claims, type: "access" }, env.ACCESS_TOKEN_SECRET, {
      subject: user.id,
      expiresIn: "15m"
    }),
    refreshToken: jwt.sign({ ...claims, type: "refresh" }, env.REFRESH_TOKEN_SECRET, {
      subject: user.id,
      expiresIn: "7d"
    })
  };
}

function setAuthCookies(res, tokens) {
  const secure = env.NODE_ENV === "production";
  res.cookie("accessToken", tokens.accessToken, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    maxAge: ACCESS_TOKEN_MAX_AGE,
    path: "/"
  });
  res.cookie("refreshToken", tokens.refreshToken, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    maxAge: REFRESH_TOKEN_MAX_AGE,
    path: "/api/auth"
  });
}

function clearAuthCookies(res) {
  const secure = env.NODE_ENV === "production";
  res.clearCookie("accessToken", { httpOnly: true, secure, sameSite: "lax", path: "/" });
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/api/auth"
  });
}

function toSafeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isVerified: user.isVerified,
    avatar: user.avatar,
    savedLocation: user.savedLocation,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

module.exports = { createAuthTokens, setAuthCookies, clearAuthCookies, toSafeUser };
