const pool = require("../config/db");
const { createHttpError } = require("../utils/httpError");
const { buildSetClause } = require("../utils/sql");

const SEMESTER_COLUMNS = "id, semester_number, start_date, end_date, created_at, updated_at";
const SUBJECT_COLUMNS = "id, semester_id, name, code, credits, professor, created_at, updated_at";

const SEMESTER_FIELDS = ["semester_number", "start_date", "end_date"];
const SUBJECT_FIELDS = ["name", "code", "credits", "professor"];

// Turn known database errors into clear client errors.
function translateDbError(error, duplicateMessage) {
  if (error.code === "23505") {
    return createHttpError(409, "ALREADY_EXISTS", duplicateMessage);
  }
  if (error.code === "23514" && error.constraint === "semesters_dates_check") {
    return createHttpError(400, "INVALID_DATE_RANGE", "end_date must be on or after start_date");
  }
  return error;
}

function semesterNotFound() {
  return createHttpError(404, "SEMESTER_NOT_FOUND", "Semester not found");
}

function subjectNotFound() {
  return createHttpError(404, "SUBJECT_NOT_FOUND", "Subject not found");
}

// ── Semesters ────────────────────────────────────────────

// Every query includes "user_id = <logged-in user>", so a user can never
// read or change another user's semesters, even with a valid semester id.

async function listSemesters(userId) {
  const result = await pool.query(
    `SELECT s.id, s.semester_number, s.start_date, s.end_date,
            s.created_at, s.updated_at,
            COUNT(sub.id)::int AS subject_count
     FROM semesters s
     LEFT JOIN subjects sub ON sub.semester_id = s.id
     WHERE s.user_id = $1
     GROUP BY s.id
     ORDER BY s.semester_number`,
    [userId]
  );

  return result.rows;
}

async function getSemester(userId, semesterId) {
  const semesterResult = await pool.query(
    `SELECT ${SEMESTER_COLUMNS} FROM semesters WHERE id = $1 AND user_id = $2`,
    [semesterId, userId]
  );

  const semester = semesterResult.rows[0];
  if (!semester) throw semesterNotFound();

  const subjectsResult = await pool.query(
    `SELECT ${SUBJECT_COLUMNS} FROM subjects WHERE semester_id = $1 ORDER BY name`,
    [semesterId]
  );

  return { ...semester, subjects: subjectsResult.rows };
}

async function createSemester(userId, data) {
  try {
    const result = await pool.query(
      `INSERT INTO semesters (user_id, semester_number, start_date, end_date)
       VALUES ($1, $2, $3, $4)
       RETURNING ${SEMESTER_COLUMNS}`,
      [userId, data.semester_number, data.start_date ?? null, data.end_date ?? null]
    );

    return result.rows[0];
  } catch (error) {
    throw translateDbError(error, `You already have semester ${data.semester_number}`);
  }
}

async function updateSemester(userId, semesterId, data) {
  const { setClause, values } = buildSetClause(SEMESTER_FIELDS, data, 3);

  try {
    const result = await pool.query(
      `UPDATE semesters SET ${setClause}
       WHERE id = $1 AND user_id = $2
       RETURNING ${SEMESTER_COLUMNS}`,
      [semesterId, userId, ...values]
    );

    if (!result.rows[0]) throw semesterNotFound();
    return result.rows[0];
  } catch (error) {
    throw translateDbError(error, `You already have semester ${data.semester_number}`);
  }
}

async function deleteSemester(userId, semesterId) {
  const result = await pool.query(
    "DELETE FROM semesters WHERE id = $1 AND user_id = $2",
    [semesterId, userId]
  );

  // rowCount 0 → it doesn't exist, or it belongs to someone else.
  if (result.rowCount === 0) throw semesterNotFound();
}

// ── Subjects ─────────────────────────────────────────────

async function createSubject(userId, semesterId, data) {
  // First make sure the semester exists AND belongs to this user.
  const semester = await pool.query(
    "SELECT id FROM semesters WHERE id = $1 AND user_id = $2",
    [semesterId, userId]
  );
  if (semester.rowCount === 0) throw semesterNotFound();

  try {
    const result = await pool.query(
      `INSERT INTO subjects (semester_id, user_id, name, code, credits, professor)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${SUBJECT_COLUMNS}`,
      [semesterId, userId, data.name, data.code ?? null, data.credits ?? null, data.professor ?? null]
    );

    return result.rows[0];
  } catch (error) {
    throw translateDbError(error, `"${data.name}" already exists in this semester`);
  }
}

async function updateSubject(userId, subjectId, data) {
  const { setClause, values } = buildSetClause(SUBJECT_FIELDS, data, 3);

  try {
    const result = await pool.query(
      `UPDATE subjects SET ${setClause}
       WHERE id = $1 AND user_id = $2
       RETURNING ${SUBJECT_COLUMNS}`,
      [subjectId, userId, ...values]
    );

    if (!result.rows[0]) throw subjectNotFound();
    return result.rows[0];
  } catch (error) {
    throw translateDbError(error, `"${data.name}" already exists in this semester`);
  }
}

async function deleteSubject(userId, subjectId) {
  const result = await pool.query(
    "DELETE FROM subjects WHERE id = $1 AND user_id = $2",
    [subjectId, userId]
  );

  if (result.rowCount === 0) throw subjectNotFound();
}

module.exports = {
  listSemesters,
  getSemester,
  createSemester,
  updateSemester,
  deleteSemester,
  createSubject,
  updateSubject,
  deleteSubject
};