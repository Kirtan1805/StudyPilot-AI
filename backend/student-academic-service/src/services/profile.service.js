const pool = require("../config/db");
const { createHttpError } = require("../utils/httpError");

// Columns returned to the client.
const PROFILE_COLUMNS = `
  user_id, full_name, college, course,
  current_year, current_semester, target_role,
  created_at, updated_at
`;

// The ONLY columns an update may touch. Column names are never taken from
// user input directly, so they can't be used for SQL injection.
const UPDATABLE_FIELDS = [
  "full_name",
  "college",
  "course",
  "current_year",
  "current_semester",
  "target_role"
];

async function getProfile(userId) {
  const result = await pool.query(
    `SELECT ${PROFILE_COLUMNS} FROM student_profiles WHERE user_id = $1`,
    [userId]
  );

  return result.rows[0] || null;
}

async function createProfile(userId, data) {
  try {
    const result = await pool.query(
      `INSERT INTO student_profiles
         (user_id, full_name, college, course, current_year, current_semester, target_role)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING ${PROFILE_COLUMNS}`,
      [
        userId,
        data.full_name,
        data.college ?? null,
        data.course ?? null,
        data.current_year ?? null,
        data.current_semester ?? null,
        data.target_role ?? null
      ]
    );

    return result.rows[0];
  } catch (error) {
    // user_id is the PRIMARY KEY, so a second profile hits error 23505.
    if (error.code === "23505") {
      throw createHttpError(409, "PROFILE_EXISTS", "You already have a profile. Use PATCH to update it.");
    }
    throw error;
  }
}

async function updateProfile(userId, data) {
  // Keep only the fields that were sent, e.g. ["college", "current_year"].
  const fields = UPDATABLE_FIELDS.filter((field) => field in data);

  // Build "college = $2, current_year = $3" ($1 is the user id).
  const setClause = fields.map((field, index) => `${field} = $${index + 2}`).join(", ");
  const values = fields.map((field) => data[field]);

  const result = await pool.query(
    `UPDATE student_profiles
     SET ${setClause}
     WHERE user_id = $1
     RETURNING ${PROFILE_COLUMNS}`,
    [userId, ...values]
  );

  return result.rows[0] || null;
}

module.exports = { getProfile, createProfile, updateProfile };