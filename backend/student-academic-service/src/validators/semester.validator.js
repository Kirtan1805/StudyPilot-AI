const { z } = require("zod");

// "2026-07-01" style dates. null clears the value.
const optionalDate = z.iso.date("Use the format YYYY-MM-DD").nullable().optional();

const optionalText = (maxLength) =>
  z.string().trim().min(1, "Must not be empty").max(maxLength).nullable().optional();

// ── Route parameters ─────────────────────────────────────
const semesterIdParams = z.object({
  semesterId: z.uuid("Invalid semester id")
});

const subjectIdParams = z.object({
  subjectId: z.uuid("Invalid subject id")
});

// ── Semesters ────────────────────────────────────────────
const semesterFields = {
  semester_number: z.number({ error: "Semester number is required" })
    .int("Must be a whole number").min(1).max(12),
  start_date: optionalDate,
  end_date: optionalDate
};

// When both dates are sent, the end can't be before the start.
// (Dates in YYYY-MM-DD format compare correctly as plain text.)
const datesInOrder = (data) =>
  !data.start_date || !data.end_date || data.end_date >= data.start_date;

const dateOrderError = {
  message: "end_date must be on or after start_date",
  path: ["end_date"]
};

const createSemesterSchema = z
  .strictObject(semesterFields)
  .refine(datesInOrder, dateOrderError);

const updateSemesterSchema = z
  .strictObject(semesterFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update"
  })
  .refine(datesInOrder, dateOrderError);

// ── Subjects ─────────────────────────────────────────────
const subjectFields = {
  name: z.string({ error: "Subject name is required" }).trim().min(2, "Must be at least 2 characters").max(120),
  code: optionalText(20),
  credits: z.number().int("Must be a whole number").min(0).max(10).nullable().optional(),
  professor: optionalText(100)
};

const createSubjectSchema = z.strictObject(subjectFields);

const updateSubjectSchema = z
  .strictObject(subjectFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update"
  });

module.exports = {
  semesterIdParams,
  subjectIdParams,
  createSemesterSchema,
  updateSemesterSchema,
  createSubjectSchema,
  updateSubjectSchema
};