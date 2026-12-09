const crypto = require("crypto");

// Give every incoming request a unique ID, e.g. "3f9a2c1e-7b4d-4e8a-9f12-6c3d8a1b2e4f".
// The gateway is the entry point, so it ALWAYS creates a fresh ID and never
// trusts one sent by the client (it could be fake or break our logs).
function requestId(req, res, next) {
  req.id = crypto.randomUUID();
  res.setHeader("X-Request-Id", req.id); // the client can quote it when reporting a problem
  next();
}

module.exports = { requestId };