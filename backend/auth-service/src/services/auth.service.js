const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

// ─────────────────────────────────────────────
// Settings (change them in ONE place)
// ─────────────────────────────────────────────
const BCRYPT_ROUNDS = 12;
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const JWT_ISSUER = "studypilot-auth";

// A real bcrypt hash of a random value. Used so that a login for an unknown
// email takes the same time as a login for a real account (timing attack fix).
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  crypto.randomBytes(32).toString("hex"),
  BCRYPT_ROUNDS
);

// ─────────────────────────────────────────────
// Small helpers
// ─────────────────────────────────────────────

// Create an error that the controller can turn into an HTTP status.
function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

// 64 random bytes as 128 hex characters.
function generateRefreshToken() {
  return crypto.randomBytes(64).toString("hex");
}

// Refresh tokens are stored as SHA-256 hashes, never in plain text.
function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function isValidRefreshTokenFormat(token) {
  return typeof token === "string" && /^[a-f0-9]{128}$/i.test(token);
}

function getRefreshTokenExpiry() {
  return new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
}

function createAccessToken(userId, email) {
  return jwt.sign(
    { sub: userId, email },
    process.env.JWT_SECRET,
    {
      algorithm: "HS256",
      expiresIn: process.env.JWT_EXPIRES_IN || "15m",
      issuer: JWT_ISSUER
    }
  );
}

// ─────────────────────────────────────────────
// Register
// ─────────────────────────────────────────────
async function registerUser(email, password) {
  const normalizedEmail = normalizeEmail(email);

  // Quick check: gives a clean 409 in the normal case.
  const existingUser = await pool.query(
    "SELECT id FROM users WHERE LOWER(email) = $1",
    [normalizedEmail]
  );

  if (existingUser.rows.length > 0) {
    throw createHttpError(409, "Email is already registered");
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const result = await pool.query(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id, email, email_verified, created_at`,
      [normalizedEmail, passwordHash]
    );

    return result.rows[0];
  } catch (error) {
    // Two sign-ups with the same email at the same moment can both pass the
    // check above. The unique index then blocks the second INSERT with
    // PostgreSQL error code 23505 ("unique_violation").
    if (error.code === "23505") {
      throw createHttpError(409, "Email is already registered");
    }

    throw error;
  }
}

// ─────────────────────────────────────────────
// Login
// ─────────────────────────────────────────────
async function loginUser(email, password) {
  const normalizedEmail = normalizeEmail(email);

  const result = await pool.query(
    `SELECT id, email, password_hash, email_verified
     FROM users
     WHERE LOWER(email) = $1`,
    [normalizedEmail]
  );

  const user = result.rows[0];

  // ALWAYS run bcrypt, even when the user doesn't exist or has no password
  // (e.g. a Google account). Every failed login then takes about the same
  // time, so attackers can't tell which emails are registered.
  const passwordMatches = await bcrypt.compare(
    password,
    user?.password_hash || DUMMY_PASSWORD_HASH
  );

  if (!user || !user.password_hash || !passwordMatches) {
    throw createHttpError(401, "Invalid email or password");
  }

  // Create both tokens BEFORE saving, so a signing error never leaves an
  // unused session row behind.
  const accessToken = createAccessToken(user.id, user.email);
  const refreshToken = generateRefreshToken();

  await pool.query(
    `INSERT INTO sessions (user_id, refresh_token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [user.id, hashToken(refreshToken), getRefreshTokenExpiry()]
  );

  return {
    user: {
      id: user.id,
      email: user.email,
      email_verified: user.email_verified
    },
    accessToken,
    refreshToken
  };
}

// ─────────────────────────────────────────────
// Refresh (rotation inside a locked transaction)
// ─────────────────────────────────────────────
async function refreshAccessToken(refreshToken) {
  if (!isValidRefreshTokenFormat(refreshToken)) {
    throw createHttpError(401, "Invalid refresh token");
  }

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // Lock the matching session so two simultaneous refreshes can't both use it.
    const result = await client.query(
      `SELECT s.id, s.user_id, u.email
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.refresh_token_hash = $1
         AND s.expires_at > NOW()
         AND s.revoked_at IS NULL
       FOR UPDATE OF s`,
      [hashToken(refreshToken)]
    );

    const session = result.rows[0];

    if (!session) {
      throw createHttpError(401, "Invalid or expired refresh token");
    }

    const newRefreshToken = generateRefreshToken();
    const accessToken = createAccessToken(session.user_id, session.email);

    // Revoke the old session…
    await client.query(
      "UPDATE sessions SET revoked_at = NOW() WHERE id = $1",
      [session.id]
    );

    // …and store the replacement.
    await client.query(
      `INSERT INTO sessions (user_id, refresh_token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [session.user_id, hashToken(newRefreshToken), getRefreshTokenExpiry()]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return {
      accessToken,
      refreshToken: newRefreshToken
    };
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Transaction rollback failed:", rollbackError.message);
      }
    }

    throw error;
  } finally {
    client.release();
  }
}

// ─────────────────────────────────────────────
// Logout (idempotent)
// ─────────────────────────────────────────────
async function logoutUser(refreshToken) {
  // If the token is malformed, unknown or already revoked, the user is
  // effectively logged out already, so there is nothing to do.
  if (!isValidRefreshTokenFormat(refreshToken)) {
    return;
  }

  await pool.query(
    `UPDATE sessions
     SET revoked_at = NOW()
     WHERE refresh_token_hash = $1
       AND revoked_at IS NULL`,
    [hashToken(refreshToken)]
  );
}

// ─────────────────────────────────────────────
// Current user
// ─────────────────────────────────────────────
async function getUserById(userId) {
  const result = await pool.query(
    `SELECT id, email, email_verified, created_at
     FROM users
     WHERE id = $1`,
    [userId]
  );

  // null if the user was deleted after the token was issued.
  return result.rows[0] || null;
}

module.exports = {
  registerUser,
  loginUser,
  refreshAccessToken,
  logoutUser,
  getUserById
};
