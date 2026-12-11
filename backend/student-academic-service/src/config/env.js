// Settings the Student & Academic service cannot run without.
const REQUIRED_ENV_VARS = [
  "DB_HOST",
  "DB_PORT",
  "DB_NAME",
  "DB_USER",
  "DB_PASSWORD",
  "INTERNAL_API_SECRET"
];

function validateEnv() {
  const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(", ")}`);
    console.error("Copy .env.example to .env and fill in the values.");
    process.exit(1);
  }

  if (process.env.INTERNAL_API_SECRET.length < 32) {
    console.error("INTERNAL_API_SECRET must be at least 32 characters long.");
    process.exit(1);
  }
}

module.exports = { validateEnv };