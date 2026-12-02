const path = require("path");

// This script runs on its own, so it loads .env itself.
// It lives in src/scripts, so .env is two folders up.
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

const pool = require("../config/db");

async function checkDatabase() {
  try {
    const timeResult = await pool.query("SELECT NOW()");
    console.log("PostgreSQL connected successfully!");
    console.log("Database server time:", timeResult.rows[0].now);

    const tablesResult = await pool.query(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public'
       ORDER BY table_name`
    );
    const tables = tablesResult.rows.map((row) => row.table_name);
    console.log("Tables:", tables.length > 0 ? tables.join(", ") : "(none - run schema.sql)");
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

checkDatabase();
