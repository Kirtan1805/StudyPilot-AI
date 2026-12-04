const express = require("express");

const { authenticateToken } = require("../middleware/auth.middleware");
const {
  register,
  login,
  refresh,
  logout,
  getMe
} = require("../controllers/auth.controller");

const router = express.Router();

// Public routes
router.post("/register", register);
router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);

// Protected routes (a valid access token is required)
router.get("/me", authenticateToken, getMe);

module.exports = router;