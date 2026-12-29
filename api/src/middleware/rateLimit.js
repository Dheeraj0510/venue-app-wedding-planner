/**
 * Lightweight in-memory fixed-window rate limiter compatible with Module 1 error format.
 */
function createRateLimiter({ windowMs, max, message, keyGenerator }) {
  const hits = new Map();

  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) {
        hits.delete(key);
      }
    }
  }, windowMs);

  // Do not keep Node process alive solely for cleanup timer.
  if (typeof cleanup.unref === "function") {
    cleanup.unref();
  }

  return (req, res, next) => {
    const now = Date.now();
    const key = keyGenerator ? keyGenerator(req) : req.user?.id || req.ip || "anonymous";
    let entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;
    const remaining = Math.max(0, max - entry.count);

    res.set("RateLimit-Limit", String(max));
    res.set("RateLimit-Remaining", String(remaining));
    res.set("RateLimit-Reset", String(Math.ceil((entry.resetAt - now) / 1000)));

    if (entry.count > max) {
      const error = new Error(message || "Too many requests. Please try again shortly.");
      error.status = 429;
      return next(error);
    }

    return next();
  };
}

module.exports = createRateLimiter;
