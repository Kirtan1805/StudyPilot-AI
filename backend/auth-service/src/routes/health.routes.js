const express = require("express");

const { getHealth, getReadiness } = require("../controllers/health.controller");

const router = express.Router();

router.get("/health", getHealth);   // liveness
router.get("/ready", getReadiness); // readiness

module.exports = router;