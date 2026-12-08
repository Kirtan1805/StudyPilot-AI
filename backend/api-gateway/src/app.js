const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");
const cors = require("cors");

const { corsOptions } = require("./config/cors");
const healthRoutes = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");
const { notFound, errorHandler } = require("./middleware/error.middleware");

const app = express();

// 1. Security headers.
app.use(helmet());

// 2. CORS: decide which websites may call the gateway from a browser.
//    It also answers browser "preflight" OPTIONS requests automatically.
app.use(cors(corsOptions));

// 3. Request logging.
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));


// 4. Routes.
app.use("/", healthRoutes);
app.use("/api/auth", authRoutes);

// 5. JSON 404 and error handler (always last).
app.use(notFound);
app.use(errorHandler);

module.exports = app;