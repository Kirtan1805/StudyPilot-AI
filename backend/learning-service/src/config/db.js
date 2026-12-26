const { Pool, types } = require("pg");

// PostgreSQL DATE columns (type id 1082) hold a calendar day, like "2026-07-01".
// By default pg turns them into JavaScript Date objects at LOCAL midnight, which
// in India (UTC+5:30) prints as the PREVIOUS day: "2026-06-30T18:30:00.000Z".
// Returning the plain text keeps the date exactly as stored.
types.setTypeParser(1082, (value) => value);

// NUMERIC columns (type id 1700), like a score of 18.50, arrive as TEXT by
// default ("18.50"), because NUMERIC can hold numbers too big for JavaScript.
// Our scores are small, so turning them into normal numbers is safe.
types.setTypeParser(1700, (value) => parseFloat(value));

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000
});

// Without this listener, an error on an idle connection would crash the service.
pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error.message);
});

module.exports = pool;