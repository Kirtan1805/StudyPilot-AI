const path = require("path");

// 1. Load .env from the student-academic-service folder.
require("dotenv").config({ path: path.resolve(__dirname, "../.env"), quiet: true });

// 2. Stop immediately if required settings are missing.
const { validateEnv } = require("./config/env");
validateEnv();

// 3. Load the app and the database pool.
const app = require("./app");
const pool = require("./config/db");

const PORT = Number(process.env.PORT) || 5002;
const SHUTDOWN_TIMEOUT_MS = 10000;

// 4. Start listening. In Express 5 the callback ALSO runs when starting fails,
//    with the error as its first argument, so we must check it.
const server = app.listen(PORT, (error) => {
  if (error) {
    if (error.code === "EADDRINUSE") {
      console.error(`Port ${PORT} is already in use. Is the Student & Academic Service already running?`);
    } else {
      console.error("Failed to start the Student & Academic Service:", error.message);
    }
    process.exit(1);
  }

  console.log(`Student & Academic Service running on port ${PORT}`);
});

// 6. Graceful shutdown: stop accepting new requests, let current ones finish,
//    close the database pool, then exit.
let isShuttingDown = false;

function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`${signal} received: shutting down gracefully...`);

  // Safety net: if something hangs, force the exit after 10 seconds.
  const forceExitTimer = setTimeout(() => {
    console.error("Shutdown took too long. Forcing exit.");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExitTimer.unref();

  server.close(async (error) => {
    if (error) {
      console.error("Error while closing the HTTP server:", error.message);
    }

    try {
      await pool.end();
      console.log("Database connections closed.");
    } catch (poolError) {
      console.error("Error while closing the database pool:", poolError.message);
    }

    console.log("Student & Academic Service stopped.");
    process.exit(error ? 1 : 0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));   
process.on("SIGTERM", () => shutdown("SIGTERM")); 