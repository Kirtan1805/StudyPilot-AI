const crypto = require("crypto");

// Only letters, digits and dashes, max 64 characters (a UUID fits).
const VALID_REQUEST_ID = /^[A-Za-z0-9-]{1,64}$/;

// Reuse the ID from the gateway, so both services log the same ID.
// If there is none (a direct call) or it looks odd, create a new one.
function requestId(req, res, next) {
  const incomingId = req.headers["x-request-id"];

  req.id = typeof incomingId === "string" && VALID_REQUEST_ID.test(incomingId)
    ? incomingId
    : crypto.randomUUID();

  res.setHeader("X-Request-Id", req.id);
  next();
}

module.exports = { requestId };