const express = require("express");

const { getHealth, getReadiness } = require("../controllers/health.controller");

const router = express.Router();

router.get("/health", getHealth);   // liveness: is the gateway alive?
router.get("/ready", getReadiness); // readiness: are all services ready?

module.exports = router;