const jwt = require("jsonwebtoken");

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;

  // 1. The header must exist and start with "Bearer ".
  if (typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      status: "error",
      code: "TOKEN_MISSING",
      message: "Access token is required"
    });
  }

  // 2. Everything after "Bearer " (7 characters) is the token.
  //    slice + trim also copes with extra spaces, unlike split(" ")[1].
  const token = authHeader.slice(7).trim();

  if (!token) {
    return res.status(401).json({
      status: "error",
      code: "TOKEN_MISSING",
      message: "Access token is required"
    });
  }

  try {
    // 3. Check signature, expiry, issuer, and allow ONLY the HS256 algorithm.
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: "studypilot-auth",
      algorithms: ["HS256"]
    });

    // 4. Attach the verified identity for the next handler.
    req.user = {
      id: decoded.sub,
      email: decoded.email
    };

    return next();
  } catch (error) {
    // 5. Tell the client WHY, so the frontend knows whether to refresh or log out.
    const isExpired = error.name === "TokenExpiredError";

    return res.status(401).json({
      status: "error",
      code: isExpired ? "TOKEN_EXPIRED" : "TOKEN_INVALID",
      message: isExpired ? "Access token has expired" : "Invalid access token"
    });
  }
}

module.exports = { authenticateToken };