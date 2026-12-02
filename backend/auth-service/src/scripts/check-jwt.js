const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

const jwt = require("jsonwebtoken");

// Accept the token as an argument, or fall back to TEST_JWT in .env.
const token = process.argv[2] || process.env.TEST_JWT;

if (!token) {
  console.error("Usage: npm run jwt:check -- <token>");
  process.exit(1);
}

try {
  const decoded = jwt.verify(token, process.env.JWT_SECRET, {
    issuer: "studypilot-auth",
    algorithms: ["HS256"]
  });

  console.log("JWT verified successfully!");
  console.log("Subject (user ID):", decoded.sub);
  console.log("Email:", decoded.email);
  console.log("Issuer:", decoded.iss);
  console.log("Issued at:", new Date(decoded.iat * 1000).toISOString());
  console.log("Expires at:", new Date(decoded.exp * 1000).toISOString());
} catch (error) {
  console.error("JWT verification failed:", error.message);
  process.exitCode = 1;
}
