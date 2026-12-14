const pool = require("../config/db");
const { createHttpError } = require("../utils/httpError");
const { buildSetClause } = require("../utils/sql");
const { percentage } = require("../utils/academicMath");
const { assertSubjectOwner } = require("./ownership.service");

const ASSESSMENT_COLUMNS = `
  id, subject_id, title, assessment_type, score, max_score,
  assessed_on, created_at, updated_at
`;

const ASSESSMENT_FIELDS = ["title", "assessment_type", "score", "max_score", "assessed_on"];

// Add a percentage to each row, e.g. 18 / 20 → 90.
function withPercentage(assessment) {
  return { ...assessment, percentage: percentage(assessment.score, assessment.max_score) };
}

function assessmentNotFound() {
  return createHttpError(404, "ASSESSMENT_NOT_FOUND", "Assessment not found");
}

async function listAssessments(userId, subjectId) {
  await assertSubjectOwner(userId, subjectId);

  const result = await pool.query(
    `SELECT ${ASSESSMENT_COLUMNS} FROM assessments
     WHERE subject_id = $1
     ORDER BY assessed_on NULLS LAST, created_at`,
    [subjectId]
  );

  return result.rows.map(withPercentage);
}

async function createAssessment(userId, subjectId, data) {
  await assertSubjectOwner(userId, subjectId);

  const result = await pool.query(
    `INSERT INTO assessments
       (subject_id, user_id, title, assessment_type, score, max_score, assessed_on)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ${ASSESSMENT_COLUMNS}`,
    [subjectId, userId, data.title, data.assessment_type, data.score, data.max_score, data.assessed_on ?? null]
  );

  return withPercentage(result.rows[0]);
}

async function updateAssessment(userId, assessmentId, data) {
  const { setClause, values } = buildSetClause(ASSESSMENT_FIELDS, data, 3);

  try {
    const result = await pool.query(
      `UPDATE assessments SET ${setClause}
       WHERE id = $1 AND user_id = $2
       RETURNING ${ASSESSMENT_COLUMNS}`,
      [assessmentId, userId, ...values]
    );

    if (!result.rows[0]) throw assessmentNotFound();
    return withPercentage(result.rows[0]);
  } catch (error) {
    // e.g. PATCH { "score": 25 } when the stored max_score is 20.
    if (error.code === "23514" && error.constraint === "assessments_score_within_max") {
      throw createHttpError(400, "SCORE_EXCEEDS_MAX", "score can't be greater than max_score");
    }
    throw error;
  }
}

async function deleteAssessment(userId, assessmentId) {
  const result = await pool.query(
    "DELETE FROM assessments WHERE id = $1 AND user_id = $2",
    [assessmentId, userId]
  );

  if (result.rowCount === 0) throw assessmentNotFound();
}

module.exports = { listAssessments, createAssessment, updateAssessment, deleteAssessment };