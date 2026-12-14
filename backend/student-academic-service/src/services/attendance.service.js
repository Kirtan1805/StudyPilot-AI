const pool = require("../config/db");
const { createHttpError } = require("../utils/httpError");
const { attendanceAdvice } = require("../utils/academicMath");
const { assertSubjectOwner } = require("./ownership.service");

const RECORD_COLUMNS = "class_date, status, updated_at";

async function getAttendance(userId, subjectId) {
  await assertSubjectOwner(userId, subjectId);

  const result = await pool.query(
    `SELECT ${RECORD_COLUMNS} FROM attendance_records
     WHERE subject_id = $1
     ORDER BY class_date`,
    [subjectId]
  );

  const records = result.rows;
  const attended = records.filter((record) => record.status === "present").length;

  return {
    classes_held: records.length,
    classes_attended: attended,
    ...attendanceAdvice(records.length, attended),
    records
  };
}

// "Upsert" = INSERT, or UPDATE if that day already has a record.
// Calling it twice with the same data gives the same result (idempotent),
// which is exactly what PUT promises.
async function markAttendance(userId, subjectId, classDate, status) {
  await assertSubjectOwner(userId, subjectId);

  const result = await pool.query(
    `INSERT INTO attendance_records (subject_id, user_id, class_date, status)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (subject_id, class_date)
     DO UPDATE SET status = EXCLUDED.status
     RETURNING ${RECORD_COLUMNS}`,
    [subjectId, userId, classDate, status]
  );

  return result.rows[0];
}

async function deleteAttendance(userId, subjectId, classDate) {
  await assertSubjectOwner(userId, subjectId);

  const result = await pool.query(
    "DELETE FROM attendance_records WHERE subject_id = $1 AND class_date = $2",
    [subjectId, classDate]
  );

  if (result.rowCount === 0) {
    throw createHttpError(404, "ATTENDANCE_NOT_FOUND", "No attendance record for that date");
  }
}

module.exports = { getAttendance, markAttendance, deleteAttendance };