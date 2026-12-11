const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");
const cors = require("cors");

const { corsOptions } = require("./config/cors");
const { services } = require("./config/services");
const { createServiceProxy } = require("./proxy/createServiceProxy");
const { requestId } = require("./middleware/requestId.middleware");
const { globalLimiter } = require("./middleware/rateLimit.middleware");
const { requireAuth } = require("./middleware/auth.middleware");
const healthRoutes = require("./routes/health.routes");
const { notFound, errorHandler } = require("./middleware/error.middleware");

const app = express();

// Log lines start with the request ID, e.g. "3f9a2c1e-... POST /api/auth/login 200 95 ms".
morgan.token("id", (req) => req.id);
const LOG_FORMAT = process.env.NODE_ENV === "production"
  ? ":id :remote-addr :method :url :status :res[content-length] - :response-time ms"
  : ":id :method :url :status :response-time ms";

// 1. Tag every request with a unique ID (first, so everything after can use it).
app.use(requestId);

// 2. Security headers.
app.use(helmet());

// 3. CORS (also answers browser preflight OPTIONS requests).
app.use(cors(corsOptions));

// 4. Request logging.
app.use(morgan(LOG_FORMAT));

// 5. Flood protection for everything behind the gateway.
app.use(globalLimiter);

// 6. The gateway's own routes: /health and /ready.
app.use("/", healthRoutes);

// 7. Forward each prefix to its service, e.g. /api/auth/* → auth-service.
//    Services marked requiresAuth get the token check BEFORE the proxy.
for (const service of services) {
  const guards = service.requiresAuth ? [requireAuth] : [];
  app.use(service.prefix, ...guards, createServiceProxy(service));
}

// 8. JSON 404 and error handler (always last).
app.use(notFound);
app.use(errorHandler);

module.exports = app;