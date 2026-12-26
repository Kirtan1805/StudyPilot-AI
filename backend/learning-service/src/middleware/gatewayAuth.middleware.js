const crypto = require("crypto");

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Compare two secrets in constant time, so attackers can't guess the secret
// character by character by measuring how long the comparison takes.
function secretsMatch(received, expected) {
  if (typeof received !== "string") return false;

  const receivedBuffer = Buffer.from(received);
  const expectedBuffer = Buffer.from(expected);

  return receivedBuffer.length === expectedBuffer.length
    && crypto.timingSafeEqual(receivedBuffer, expectedBuffer);
}

// This service never sees JWTs. The API Gateway verifies the token and sends:
//   X-Internal-Secret: proves the request really came through the gateway
//   X-User-Id / X-User-Email: who the logged-in user is
function requireGatewayUser(req, res, next) {
  if (!secretsMatch(req.headers["x-internal-secret"], process.env.INTERNAL_API_SECRET)) {
    return res.status(401).json({
      status: "error",
      code: "UNTRUSTED_REQUEST",
      message: "Requests must come through the API Gateway"
    });
  }

  const userId = req.headers["x-user-id"];

  if (typeof userId !== "string" || !UUID_PATTERN.test(userId)) {
    return res.status(401).json({
      status: "error",
      code: "USER_MISSING",
      message: "Authenticated user is required"
    });
  }

  req.user = {
    id: userId,
    email: req.headers["x-user-email"] || null
  };

  return next();
}

module.exports = { requireGatewayUser };