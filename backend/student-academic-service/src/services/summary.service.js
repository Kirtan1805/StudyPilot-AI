const pool = require("../config/db");
const {
  MIN_ATTENDANCE_PERCENT,
  percentage,
  gradeFor,
  attendanceAdvice,
  estimateSgpa
} = require("../utils/academicMath");
const { getOwnedSemester } = require("./ownership.service");

async function getSemesterSummary(userId, semesterId) {
  const semester = await getOwnedSemester(userId, semesterId);

  // Each subject with its mark totals and attendance counts.
  // The totals are calculated in SUBQUERIES first. Joining assessments and
  // attendance directly would multiply rows (3 marks × 20 classes = 60 rows)
  // and every SUM and COUNT would come out wrong.
  const result = await pool.query(
    `SELECT sub.id, sub.name, sub.code, sub.credits,
            COALESCE(m.assessment_count, 0) AS assessment_count,
            COALESCE(m.total_score, 0) AS total_score,
            COALESCE(m.total_max, 0) AS total_max,
            COALESCE(a.classes_held, 0) AS classes_held,
            COALESCE(a.classes_attended, 0) AS classes_attended
     FROM subjects sub
     LEFT JOIN (
       SELECT subject_id,
              COUNT(*)::int AS assessment_count,
              SUM(score) AS total_score,
              SUM(max_score) AS total_max
       FROM assessments
       GROUP BY subject_id
     ) m ON m.subject_id = sub.id
     LEFT JOIN (
       SELECT subject_id,
              COUNT(*)::int AS classes_held,
              COUNT(*) FILTER (WHERE status = 'present')::int AS classes_attended
       FROM attendance_records
       GROUP BY subject_id
     ) a ON a.subject_id = sub.id
     WHERE sub.semester_id = $1 AND sub.user_id = $2
     ORDER BY sub.name`,
    [semesterId, userId]
  );

  const subjects = result.rows.map((row) => {
    const marksPercent = percentage(row.total_score, row.total_max);
    const grade = gradeFor(marksPercent);

    return {
      id: row.id,
      name: row.name,
      code: row.code,
      credits: row.credits,
      marks: {
        assessment_count: row.assessment_count,
        total_score: row.total_score,
        total_max: row.total_max,
        percentage: marksPercent,
        grade: grade ? grade.grade : null,
        grade_points: grade ? grade.points : null
      },
      attendance: {
        classes_held: row.classes_held,
        classes_attended: row.classes_attended,
        ...attendanceAdvice(row.classes_held, row.classes_attended)
      }
    };
  });

  const { sgpa, credits_counted } = estimateSgpa(
    subjects.map((s) => ({ credits: s.credits, grade_points: s.marks.grade_points }))
  );

  const totalHeld = subjects.reduce((sum, s) => sum + s.attendance.classes_held, 0);
  const totalAttended = subjects.reduce((sum, s) => sum + s.attendance.classes_attended, 0);

  return {
    semester,
    overall: {
      estimated_sgpa: sgpa,
      credits_counted,
      attendance_percentage: percentage(totalAttended, totalHeld),
      minimum_attendance_percent: MIN_ATTENDANCE_PERCENT,
      low_attendance_subjects: subjects
        .filter((s) => s.attendance.status === "LOW")
        .map((s) => s.name)
    },
    subjects,
    note: "Grades and SGPA are estimates on a common 10-point scale; your university's rules may differ."
  };
}

module.exports = { getSemesterSummary };