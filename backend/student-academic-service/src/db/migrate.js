const fs = require("fs");
const path = require("path");

// This script runs on its own (npm run migrate), so it loads .env itself.
require("dotenv").config({ path: path.resolve(__dirname, "../../.env"), quiet: true });

const pool = require("../config/db");

const MIGRATIONS_DIR = path.resolve(__dirname, "../../migrations");

async function migrate() {
  const client = await pool.connect();

  try {
    // 1. A table that remembers which migration files have already run.
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const appliedResult = await client.query("SELECT name FROM schema_migrations");
    const applied = new Set(appliedResult.rows.map((row) => row.name));

    // 2. All .sql files, in name order: 001_..., 002_..., 003_...
    const files = fs.readdirSync(MIGRATIONS_DIR)
      .filter((file) => file.endsWith(".sql"))
      .sort();

    let appliedCount = 0;

    // 3. Run each NEW file inside a transaction: all of it, or none of it.
    for (const file of files) {
      if (applied.has(file)) continue;

      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
      console.log(`Applying ${file}...`);

      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw new Error(`${file} failed: ${error.message}`);
      }

      appliedCount += 1;
    }

    console.log(appliedCount === 0
      ? "Database is already up to date."
      : `Applied ${appliedCount} migration(s).`);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((error) => {
  console.error("Migration failed:", error.message);
  process.exitCode = 1;
});