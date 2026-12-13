const express = require("express");

const { validateBody } = require("../middleware/validate.middleware");
const { createProfileSchema, updateProfileSchema } = require("../validators/profile.validator");
const {
  getMyProfile,
  createMyProfile,
  updateMyProfile
} = require("../controllers/profile.controller");

const router = express.Router();

// "My" profile: always the logged-in user's, taken from req.user.id.
// (The gateway-user check now runs once in app.js for every protected route.)
router.get("/profile", getMyProfile);
router.post("/profile", validateBody(createProfileSchema), createMyProfile);
router.patch("/profile", validateBody(updateProfileSchema), updateMyProfile);

module.exports = router;