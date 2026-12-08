const path = require("path");

// 1. Load .env from the api-gateway folder.
require("dotenv").config({ path: path.resolve(__dirname, "../.env"), quiet: true });

// 2. Stop immediately if required settings are missing or invalid.
const { validateEnv } = require("./config/env");
validateEnv();

// 3. Load the app (cors.js reads CORS_ORIGINS when it loads).
const app = require("./app");

const PORT = Number(process.env.PORT) || 3000;
const SHUTDOWN_TIMEOUT_MS = 10000;

// 4. Start listening (Express 5 passes startup errors to this callback).
const server = app.listen(PORT, (error) => {
  if (error) {
    if (error.code === "EADDRINUSE") {
      console.error(`Port ${PORT} is already in use. Is the API Gateway already running?`);
    } else {
      console.error("Failed to start the API Gateway:", error.message);
    }
    process.exit(1);
  }

  console.log(`API Gateway running on port ${PORT}`);
});

// 5. Graceful shutdown.
let isShuttingDown = false;

function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`${signal} received: shutting down gracefully...`);

  const forceExitTimer = setTimeout(() => {
    console.error("Shutdown took too long. Forcing exit.");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExitTimer.unref();

  server.close((error) => {
    if (error) {
      console.error("Error while closing the HTTP server:", error.message);
    }
    console.log("API Gateway stopped.");
    process.exit(error ? 1 : 0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));