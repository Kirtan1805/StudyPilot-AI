const pool = require("../config/db");
const { createHttpError } = require("../utils/httpError");

// Throws 404 unless the subject exists AND belongs to this user.
// (404, not 403, so we never reveal that someone else's subject exists.)
async function assertSubjectOwner(userId, subjectId) {
  const result = await pool.query(
    "SELECT id FROM subjects WHERE id = $1 AND user_id = $2",
    [subjectId, userId]
  );

  if (result.rowCount === 0) {
    throw createHttpError(404, "SUBJECT_NOT_FOUND", "Subject not found");
  }
}

// Same check for semesters. Returns the semester's basic info.
async function getOwnedSemester(userId, semesterId) {
  const result = await pool.query(
    "SELECT id, semester_number, start_date, end_date FROM semesters WHERE id = $1 AND user_id = $2",
    [semesterId, userId]
  );

  if (result.rowCount === 0) {
    throw createHttpError(404, "SEMESTER_NOT_FOUND", "Semester not found");
  }

  return result.rows[0];
}

module.exports = { assertSubjectOwner, getOwnedSemester };