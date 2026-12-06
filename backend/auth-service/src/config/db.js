const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 10,                        // at most 10 connections at once
  idleTimeoutMillis: 30000,       // close a connection that's idle for 30 s
  connectionTimeoutMillis: 5000   // give up if connecting takes over 5 s
});

// If PostgreSQL restarts or drops an IDLE connection, pg emits "error".
// Without this listener, that event would crash the whole service.
pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error.message);
});

module.exports = pool;