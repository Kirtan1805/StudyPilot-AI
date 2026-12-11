const jwt = require("jsonwebtoken");

// Verifies the access token ONCE, at the front door, for services that need a
// logged-in user. The services behind the gateway never see or check JWTs.
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      status: "error",
      code: "TOKEN_MISSING",
      message: "Access token is required"
    });
  }

  const token = authHeader.slice(7).trim();

  if (!token) {
    return res.status(401).json({
      status: "error",
      code: "TOKEN_MISSING",
      message: "Access token is required"
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: "studypilot-auth",
      algorithms: ["HS256"]
    });

    req.user = {
      id: decoded.sub,
      email: decoded.email
    };

    return next();
  } catch (error) {
    const isExpired = error.name === "TokenExpiredError";

    return res.status(401).json({
      status: "error",
      code: isExpired ? "TOKEN_EXPIRED" : "TOKEN_INVALID",
      message: isExpired ? "Access token has expired" : "Invalid access token"
    });
  }
}

module.exports = { requireAuth };