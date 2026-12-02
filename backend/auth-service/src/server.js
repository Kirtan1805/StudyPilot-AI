const path = require("path");

// 1. Load .env from the auth-service folder (works from any directory).
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

// 2. Stop immediately if required settings are missing.
const { validateEnv } = require("./config/env");
validateEnv();

// 3. Only now load the app (db.js reads process.env when it loads).
const app = require("./app");

const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
  console.log(`Auth Service running on port ${PORT}`);
});
