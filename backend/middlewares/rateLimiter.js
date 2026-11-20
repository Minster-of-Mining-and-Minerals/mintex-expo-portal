"use strict";

/**
 * In-memory sliding window rate limiter
 * @param {Object} options
 * @param {number} options.windowMs - Time window in milliseconds (default: 60,000 / 1 min)
 * @param {number} options.max - Max requests allowed per IP within windowMs (default: 60)
 * @param {string} options.message - Error message returned when rate limit exceeded
 */
const rateLimiter = ({
  windowMs = 60 * 1000,
  max = 60,
  message = "Too many requests from this IP, please try again later.",
} = {}) => {
  const requests = new Map();

  // Periodic cleanup every 5 minutes to prevent memory leaks
  setInterval(() => {
    const now = Date.now();
    for (const [ip, timestamps] of requests.entries()) {
      const valid = timestamps.filter((t) => now - t < windowMs);
      if (valid.length === 0) {
        requests.delete(ip);
      } else {
        requests.set(ip, valid);
      }
    }
  }, 5 * 60 * 1000).unref();

  return (req, res, next) => {
    const ip = req.ip || req.connection?.remoteAddress || "unknown_ip";
    const now = Date.now();

    const clientRequests = requests.get(ip) || [];
    const recentRequests = clientRequests.filter((timestamp) => now - timestamp < windowMs);

    if (recentRequests.length >= max) {
      return res.status(429).json({
        success: false,
        error: {
          code: "rate_limit_exceeded",
          message,
        },
      });
    }

    recentRequests.push(now);
    requests.set(ip, recentRequests);

    res.setHeader("X-RateLimit-Limit", max);
    res.setHeader("X-RateLimit-Remaining", Math.max(0, max - recentRequests.length));

    next();
  };
};

module.exports = rateLimiter;

