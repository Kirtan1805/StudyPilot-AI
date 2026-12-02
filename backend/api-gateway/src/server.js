const path = require("path");

require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

// The gateway is useless without knowing where the services are.
const REQUIRED_ENV_VARS = ["AUTH_SERVICE_URL"];
const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);

if (missing.length > 0) {
  console.error(`Missing required environment variables: ${missing.join(", ")}`);
  console.error("Copy .env.example to .env and fill in the values.");
  process.exit(1);
}

const app = require("./app");

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
});
