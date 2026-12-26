const pool = require("../config/db");
const { createHttpError } = require("../utils/httpError");
const { buildSetClause } = require("../utils/sql");

// is_overdue is calculated by the database on every read: not done, and the
// due date has passed. (CURRENT_DATE is the database server's date, UTC.)
// COALESCE: with no due date the comparison gives NULL, which we turn into false.
const TASK_COLUMNS = `
  id, title, description, subject_name, task_type, priority, status,
  due_date, estimated_minutes, completed_at, created_at, updated_at,
  COALESCE(status <> 'done' AND due_date < CURRENT_DATE, false) AS is_overdue
`;

const TASK_FIELDS = [
  "title", "description", "subject_name", "task_type",
  "priority", "status", "due_date", "estimated_minutes"
];

// The client picks a sort NAME; the SQL comes only from this fixed map,
// so user input never ends up inside ORDER BY (SQL injection safe).
const SORT_SQL = {
  due_date: "due_date ASC NULLS LAST, created_at DESC",
  "-due_date": "due_date DESC NULLS LAST, created_at DESC",
  created_at: "created_at ASC",
  "-created_at": "created_at DESC",
  priority: "CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, due_date ASC NULLS LAST"
};

function taskNotFound() {
  return createHttpError(404, "TASK_NOT_FOUND", "Task not found");
}

async function listTasks(userId, query) {
  // Build the WHERE clause one filter at a time. Every VALUE goes into
  // `values` and is referenced as $1, $2... never pasted into the SQL text.
  const conditions = ["user_id = $1"];
  const values = [userId];

  function addFilter(sqlWithPlaceholder, value) {
    values.push(value);
    conditions.push(sqlWithPlaceholder.replace("?", `$${values.length}`));
  }

  if (query.status) addFilter("status = ?", query.status);
  if (query.priority) addFilter("priority = ?", query.priority);
  if (query.task_type) addFilter("task_type = ?", query.task_type);
  if (query.due_from) addFilter("due_date >= ?", query.due_from);
  if (query.due_to) addFilter("due_date <= ?", query.due_to);
  if (query.search) addFilter("title ILIKE ?", `%${query.search}%`);

  const where = conditions.join(" AND ");
  const offset = (query.page - 1) * query.limit;

  // 1. How many tasks match in total (for "page 2 of 5").
  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM study_tasks WHERE ${where}`,
    values
  );
  const total = countResult.rows[0].total;

  // 2. Just the tasks for this page.
  const tasksResult = await pool.query(
    `SELECT ${TASK_COLUMNS} FROM study_tasks
     WHERE ${where}
     ORDER BY ${SORT_SQL[query.sort]}
     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    [...values, query.limit, offset]
  );

  return {
    tasks: tasksResult.rows,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      total_pages: Math.ceil(total / query.limit)
    }
  };
}

async function getTask(userId, taskId) {
  const result = await pool.query(
    `SELECT ${TASK_COLUMNS} FROM study_tasks WHERE id = $1 AND user_id = $2`,
    [taskId, userId]
  );

  if (!result.rows[0]) throw taskNotFound();
  return result.rows[0];
}

async function createTask(userId, data) {
  const result = await pool.query(
    `INSERT INTO study_tasks
       (user_id, title, description, subject_name, task_type, priority, status, due_date, estimated_minutes)
     VALUES ($1, $2, $3, $4, COALESCE($5, 'study'), COALESCE($6, 'medium'), COALESCE($7, 'todo'), $8, $9)
     RETURNING ${TASK_COLUMNS}`,
    [
      userId,
      data.title,
      data.description ?? null,
      data.subject_name ?? null,
      data.task_type ?? null,
      data.priority ?? null,
      data.status ?? null,
      data.due_date ?? null,
      data.estimated_minutes ?? null
    ]
  );

  return result.rows[0];
}

async function updateTask(userId, taskId, data) {
  const { setClause, values } = buildSetClause(TASK_FIELDS, data, 3);

  const result = await pool.query(
    `UPDATE study_tasks SET ${setClause}
     WHERE id = $1 AND user_id = $2
     RETURNING ${TASK_COLUMNS}`,
    [taskId, userId, ...values]
  );

  if (!result.rows[0]) throw taskNotFound();
  return result.rows[0];
}

async function deleteTask(userId, taskId) {
  const result = await pool.query(
    "DELETE FROM study_tasks WHERE id = $1 AND user_id = $2",
    [taskId, userId]
  );

  if (result.rowCount === 0) throw taskNotFound();
}

module.exports = { listTasks, getTask, createTask, updateTask, deleteTask };