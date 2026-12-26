const { z } = require("zod");

const TASK_TYPES = ["study", "revision", "assignment", "practice", "interview_prep", "other"];
const PRIORITIES = ["low", "medium", "high"];
const STATUSES = ["todo", "in_progress", "done"];
const SORT_OPTIONS = ["due_date", "-due_date", "created_at", "-created_at", "priority"];

const optionalText = (maxLength) =>
  z.string().trim().min(1, "Must not be empty").max(maxLength).nullable().optional();

// ── Route parameters ─────────────────────────────────────
const taskIdParams = z.object({
  taskId: z.uuid("Invalid task id")
});

// ── Body ─────────────────────────────────────────────────
const taskFields = {
  title: z.string({ error: "Title is required" }).trim().min(2, "Must be at least 2 characters").max(150),
  description: optionalText(2000),
  subject_name: optionalText(120),
  task_type: z.enum(TASK_TYPES, { error: `Must be one of: ${TASK_TYPES.join(", ")}` }).optional(),
  priority: z.enum(PRIORITIES, { error: `Must be one of: ${PRIORITIES.join(", ")}` }).optional(),
  status: z.enum(STATUSES, { error: `Must be one of: ${STATUSES.join(", ")}` }).optional(),
  due_date: z.iso.date("Use the format YYYY-MM-DD").nullable().optional(),
  estimated_minutes: z.number().int("Must be a whole number").min(5).max(600).nullable().optional()
};

const createTaskSchema = z.strictObject(taskFields);

const updateTaskSchema = z
  .strictObject(taskFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update"
  });

// ── Query string: GET /tasks?status=todo&page=2&limit=10&sort=due_date ──
const listTasksQuery = z
  .object({
    status: z.enum(STATUSES).optional(),
    priority: z.enum(PRIORITIES).optional(),
    task_type: z.enum(TASK_TYPES).optional(),
    due_from: z.iso.date("Use the format YYYY-MM-DD").optional(),
    due_to: z.iso.date("Use the format YYYY-MM-DD").optional(),
    search: z.string().trim().min(1).max(100).optional(),
    sort: z.enum(SORT_OPTIONS).default("due_date"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20)
  })
  .refine((q) => !q.due_from || !q.due_to || q.due_to >= q.due_from, {
    message: "due_to must be on or after due_from",
    path: ["due_to"]
  });

module.exports = { taskIdParams, createTaskSchema, updateTaskSchema, listTasksQuery };