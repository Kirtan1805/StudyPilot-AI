const REQUIRED_ENV_VARS = ["AUTH_SERVICE_URL", "CORS_ORIGINS"];

// Service addresses must be valid URLs, e.g. http://localhost:5001
const URL_ENV_VARS = ["AUTH_SERVICE_URL"];

function validateEnv() {
  const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(", ")}`);
    console.error("Copy .env.example to .env and fill in the values.");
    process.exit(1);
  }

  for (const key of URL_ENV_VARS) {
    try {
      new URL(process.env[key]); // throws if the text is not a valid URL
    } catch {
      console.error(`${key} must be a valid URL (for example http://localhost:5001).`);
      process.exit(1);
    }
  }
}

module.exports = { validateEnv };