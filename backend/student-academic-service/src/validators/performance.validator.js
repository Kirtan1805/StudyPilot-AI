const { z } = require("zod");

const ASSESSMENT_TYPES = ["quiz", "assignment", "midterm", "final", "lab", "project", "other"];

// ── Route parameters ─────────────────────────────────────
const assessmentIdParams = z.object({
  assessmentId: z.uuid("Invalid assessment id")
});

const attendanceParams = z.object({
  subjectId: z.uuid("Invalid subject id"),
  classDate: z.iso.date("Use the format YYYY-MM-DD")
});

// ── Assessments (marks) ──────────────────────────────────
const assessmentFields = {
  title: z.string({ error: "Title is required" }).trim().min(2, "Must be at least 2 characters").max(100),
  assessment_type: z.enum(ASSESSMENT_TYPES, {
    error: `Must be one of: ${ASSESSMENT_TYPES.join(", ")}`
  }),
  score: z.number({ error: "Score is required" }).min(0).max(1000),
  max_score: z.number({ error: "Max score is required" }).positive("Must be greater than 0").max(1000),
  assessed_on: z.iso.date("Use the format YYYY-MM-DD").nullable().optional()
};

// When both are sent, the score can't be higher than the maximum.
const scoreWithinMax = (data) =>
  data.score === undefined || data.max_score === undefined || data.score <= data.max_score;

const scoreError = { message: "score can't be greater than max_score", path: ["score"] };

const createAssessmentSchema = z
  .strictObject(assessmentFields)
  .refine(scoreWithinMax, scoreError);

const updateAssessmentSchema = z
  .strictObject(assessmentFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update"
  })
  .refine(scoreWithinMax, scoreError);

// ── Attendance ───────────────────────────────────────────
const markAttendanceSchema = z.strictObject({
  status: z.enum(["present", "absent"], { error: "Must be present or absent" })
});

module.exports = {
  assessmentIdParams,
  attendanceParams,
  createAssessmentSchema,
  updateAssessmentSchema,
  markAttendanceSchema
};