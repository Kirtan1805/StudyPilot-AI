const pool = require("../config/db");

// Liveness: is the Node.js process alive?
const getHealth = (req, res) => {
  res.json({
    status: "ok",
    service: "student-academic-service"
  });
};

// Readiness: can the service reach its database?
const getReadiness = async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.json({
      status: "ok",
      service: "student-academic-service",
      database: "connected"
    });
  } catch (error) {
    console.error(`[${req.id}] Readiness check failed:`, error.message);

    res.status(503).json({
      status: "error",
      service: "student-academic-service",
      database: "disconnected"
    });
  }
};

module.exports = { getHealth, getReadiness };