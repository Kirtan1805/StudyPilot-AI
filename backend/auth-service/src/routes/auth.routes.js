const express = require("express");

const { authenticateToken } = require("../middleware/auth.middleware");
const {
  loginLimiter,
  registerLimiter,
  refreshLimiter
} = require("../middleware/rateLimit.middleware");
const {
  register,
  login,
  refresh,
  logout,
  getMe
} = require("../controllers/auth.controller");

const router = express.Router();

// Public routes (rate limited)
router.post("/register", registerLimiter, register);
router.post("/login", loginLimiter, login);
router.post("/refresh", refreshLimiter, refresh);
router.post("/logout", logout);

// Protected routes
router.get("/me", authenticateToken, getMe);

module.exports = router;