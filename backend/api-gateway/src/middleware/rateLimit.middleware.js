const { rateLimit } = require("express-rate-limit");

// General flood protection for every service behind the gateway.
const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.RATE_LIMIT_PER_MINUTE) || 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  // Health checks come from Docker / monitoring tools: never block them.
  skip: (req) => req.path === "/health" || req.path === "/ready",
  handler: (req, res, next, options) => {
    res.status(options.statusCode).json({
      status: "error",
      code: "RATE_LIMITED",
      message: "Too many requests. Please slow down."
    });
  }
});

module.exports = { globalLimiter };