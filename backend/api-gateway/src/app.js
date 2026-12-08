const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");
const cors = require("cors");

const { corsOptions } = require("./config/cors");
const { services } = require("./config/services");
const { createServiceProxy } = require("./proxy/createServiceProxy");
const healthRoutes = require("./routes/health.routes");
const { notFound, errorHandler } = require("./middleware/error.middleware");

const app = express();

// 1. Security headers.
app.use(helmet());

// 2. CORS (also answers browser preflight OPTIONS requests).
app.use(cors(corsOptions));

// 3. Request logging.
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

// 4. The gateway's own routes: /health and /ready.
app.use("/", healthRoutes);

// 5. Forward each prefix to its service, e.g. /api/auth/* → auth-service.
//    No express.json() anywhere: bodies are streamed to services untouched.
for (const service of services) {
  app.use(service.prefix, createServiceProxy(service));
}

// 6. JSON 404 and error handler (always last).
app.use(notFound);
app.use(errorHandler);

module.exports = app;