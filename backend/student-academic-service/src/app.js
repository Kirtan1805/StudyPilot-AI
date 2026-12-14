const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");

const healthRoutes = require("./routes/health.routes");
const studentRoutes = require("./routes/student.routes");
const semesterRoutes = require("./routes/semester.routes");
const performanceRoutes = require("./routes/performance.routes");
const { requestId } = require("./middleware/requestId.middleware");
const { requireJson } = require("./middleware/requireJson.middleware");
const { requireGatewayUser } = require("./middleware/gatewayAuth.middleware");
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

// 4. Bodies must be JSON, then parse them (max 10 KB).
app.use(requireJson);
app.use(express.json({ limit: "10kb" }));

// 5. Public routes: health checks (no user needed).
app.use("/", healthRoutes);

// 6. EVERYTHING below this line needs a user verified by the gateway.
app.use(requireGatewayUser);

// 7. Protected routes.
app.use("/", studentRoutes);
app.use("/", semesterRoutes);
app.use("/", performanceRoutes);

// 8. JSON 404 and the global error handler (always last).
app.use(notFound);
app.use(errorHandler);

module.exports = app;