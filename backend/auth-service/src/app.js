const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");

const healthRoutes = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");
const { globalLimiter } = require("./middleware/rateLimit.middleware");
const { notFound, errorHandler } = require("./middleware/error.middleware");

const app = express();
app.set("trust proxy", 1);

// 1. Security headers.
app.use(helmet());

// 2. Request logging.
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

// 3. Flood protection, BEFORE parsing bodies, so blocked requests cost almost nothing.
app.use(globalLimiter);

// 4. Parse JSON bodies (max 10 KB).
app.use(express.json({ limit: "10kb" }));

// 5. Routes.
app.use("/", healthRoutes);
app.use("/", authRoutes);

// 6. JSON 404 and the global error handler (always last).
app.use(notFound);
app.use(errorHandler);

module.exports = app;