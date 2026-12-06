const { rateLimit } = require("express-rate-limit");

// Builds a limiter that always answers in our standard JSON format.
function createLimiter({ windowMs, limit, message, skipSuccessfulRequests = false, skip }) {
  return rateLimit({
    windowMs,                 // the time window in milliseconds
    limit,                    // max requests per IP in that window
    skipSuccessfulRequests,   // if true, only failed requests (status >= 400) count
    skip,                     // optional: a function deciding which requests to ignore
    standardHeaders: "draft-7", // send "RateLimit" + "Retry-After" headers
    legacyHeaders: false,       // don't send the old "X-RateLimit-*" headers
    handler: (req, res, next, options) => {
      res.status(options.statusCode).json({
        status: "error",
        code: "RATE_LIMITED",
        message
      });
    }
  });
}

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;
const ONE_MINUTE = 60 * 1000;

// Login: only FAILED attempts count, so real users are never blocked.
const loginLimiter = createLimiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 5,
  skipSuccessfulRequests: true,
  message: "Too many failed login attempts. Please try again in 15 minutes."
});

// Register: stops bots from creating many accounts.
const registerLimiter = createLimiter({
  windowMs: ONE_HOUR,
  limit: 10,
  message: "Too many accounts created from this IP. Please try again later."
});

// Refresh: a normal app refreshes only a few times per hour.
const refreshLimiter = createLimiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 30,
  message: "Too many token refresh requests. Please try again later."
});

// Global: general flood protection for every route except health checks.
const globalLimiter = createLimiter({
  windowMs: ONE_MINUTE,
  limit: 100,
  skip: (req) => req.path === "/health" || req.path === "/ready",
  message: "Too many requests. Please slow down."
});

module.exports = {
  loginLimiter,
  registerLimiter,
  refreshLimiter,
  globalLimiter
};