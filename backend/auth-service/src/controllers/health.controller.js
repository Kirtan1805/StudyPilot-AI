const pool = require("../config/db");

// Liveness: is the Node.js process alive?
const getHealth = (req, res) => {
  res.json({
    status: "ok",
    service: "auth-service"
  });
};

// Readiness: can the service actually do its job (is the database reachable)?
const getReadiness = async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.json({
      status: "ok",
      service: "auth-service",
      database: "connected"
    });
  } catch (error) {
    console.error("Readiness check failed:", error.message);

    res.status(503).json({
      status: "error",
      service: "auth-service",
      database: "disconnected"
    });
  }
};

module.exports = {
  getHealth,
  getReadiness
};