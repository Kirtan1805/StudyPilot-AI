const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");

const healthRoutes = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");
const { requestId } = require("./middleware/requestId.middleware");
const { globalLimiter } = require("./middleware/rateLimit.middleware");
const { notFound, errorHandler } = require("./middleware/error.middleware");

const app = express();

// We run behind ONE proxy (the API Gateway). Trust exactly one hop, so
// req.ip is the real client IP from X-Forwarded-For (used by rate limiting).
app.set("trust proxy", 1);

// Log lines start with the request ID (the same ID the gateway logged).
morgan.token("id", (req) => req.id);
const LOG_FORMAT = process.env.NODE_ENV === "production"
  ? ":id :remote-addr :method :url :status :res[content-length] - :response-time ms"
  : ":id :method :url :status :response-time ms";

// 1. Request ID (first, so everything after can use it).
app.use(requestId);

// 2. Security headers.
app.use(helmet());

// 3. Request logging.
app.use(morgan(LOG_FORMAT));

// 4. Flood protection, before parsing bodies.
app.use(globalLimiter);

// 5. Parse JSON bodies (max 10 KB).
app.use(express.json({ limit: "10kb" }));

// 6. Routes.
app.use("/", healthRoutes);
app.use("/", authRoutes);

// 7. JSON 404 and the global error handler (always last).
app.use(notFound);
app.use(errorHandler);

module.exports = app;