const REQUIRED_ENV_VARS = [
  "AUTH_SERVICE_URL",
  "STUDENT_SERVICE_URL",
  "LEARNING_SERVICE_URL",
  "CORS_ORIGINS",
  "JWT_SECRET",
  "INTERNAL_API_SECRET"
];

// Service addresses must be full http(s) URLs, e.g. http://localhost:5001
const URL_ENV_VARS = ["AUTH_SERVICE_URL", "STUDENT_SERVICE_URL", "LEARNING_SERVICE_URL"];

// Secrets must be long enough that nobody can guess them.
const SECRET_ENV_VARS = ["JWT_SECRET", "INTERNAL_API_SECRET"];

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    // "localhost:5001" parses with protocol "localhost:", so check it explicitly.
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function validateEnv() {
  const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(", ")}`);
    console.error("Copy .env.example to .env and fill in the values.");
    process.exit(1);
  }

  for (const key of URL_ENV_VARS) {
    if (!isHttpUrl(process.env[key])) {
      console.error(`${key} must be a full http(s) URL (for example http://localhost:5001).`);
      process.exit(1);
    }
  }

  for (const key of SECRET_ENV_VARS) {
    if (process.env[key].length < 32) {
      console.error(`${key} must be at least 32 characters long.`);
      process.exit(1);
    }
  }
}

module.exports = { validateEnv };