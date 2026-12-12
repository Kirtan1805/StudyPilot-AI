const express = require("express");

const { requireGatewayUser } = require("../middleware/gatewayAuth.middleware");
const { validateBody } = require("../middleware/validate.middleware");
const { createProfileSchema, updateProfileSchema } = require("../validators/profile.validator");
const {
  getMyProfile,
  createMyProfile,
  updateMyProfile
} = require("../controllers/profile.controller");

const router = express.Router();

// Every route in this file needs a user verified by the gateway.
router.use(requireGatewayUser);

// "My" profile: always the logged-in user's, taken from req.user.id.
router.get("/profile", getMyProfile);
router.post("/profile", validateBody(createProfileSchema), createMyProfile);
router.patch("/profile", validateBody(updateProfileSchema), updateMyProfile);

module.exports = router;