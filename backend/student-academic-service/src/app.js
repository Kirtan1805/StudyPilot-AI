const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");
const { requireJson } = require("./middleware/requireJson.middleware");
const healthRoutes = require("./routes/health.routes");
const studentRoutes = require("./routes/student.routes");
const { requestId } = require("./middleware/requestId.middleware");
const { notFound, errorHandler } = require("./middleware/error.middleware");

const app = express();

// We run behind ONE proxy: the API Gateway.
app.set("trust proxy", 1);

morgan.token("id", (req) => req.id);
const LOG_FORMAT = process.env.NODE_ENV === "production"
  ? ":id :remote-addr :method :url :status :res[content-length] - :response-time ms"
  : ":id :method :url :status :response-time ms";

// 1. Request ID (reuses the gateway's ID).
app.use(requestId);

// 2. Security headers.
app.use(helmet());

// 3. Request logging.
app.use(morgan(LOG_FORMAT));

// 4. Parse JSON bodies (max 10 KB).
app.use(requireJson);
app.use(express.json({ limit: "10kb" }));

// 5. Public routes: health checks.
app.use("/", healthRoutes);

// 6. Protected routes: only users verified by the gateway.
app.use("/", studentRoutes);

// 7. JSON 404 and the global error handler (always last).
app.use(notFound);
app.use(errorHandler);

module.exports = app;