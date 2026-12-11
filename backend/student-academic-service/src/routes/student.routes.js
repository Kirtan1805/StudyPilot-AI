const express = require("express");

const { requireGatewayUser } = require("../middleware/gatewayAuth.middleware");
const { whoAmI } = require("../controllers/student.controller");

const router = express.Router();

// Every route in this file needs a user verified by the gateway.
router.use(requireGatewayUser);

router.get("/whoami", whoAmI);

module.exports = router;