// Turn zod's issues into a simple list: [{ field, message }]
function formatIssues(issues) {
  return issues.map((issue) => ({
    field: issue.path.join(".") || null,
    message: issue.message
  }));
}

// Checks req.body against a zod schema.
// Valid: req.body is replaced by the cleaned data (trimmed, unknown fields
// rejected). Invalid: 400 with a list of what is wrong, field by field.
function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
      return res.status(400).json({
        status: "error",
        code: "VALIDATION_ERROR",
        message: "Invalid request body",
        errors: formatIssues(result.error.issues)
      });
    }

    req.body = result.data;
    return next();
  };
}

// Checks URL parameters, e.g. the :semesterId in /semesters/:semesterId.
// Without this, a value like "abc" would reach PostgreSQL and fail with a 500.
function validateParams(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      return res.status(400).json({
        status: "error",
        code: "VALIDATION_ERROR",
        message: "Invalid URL parameter",
        errors: formatIssues(result.error.issues)
      });
    }

    return next();
  };
}

// Checks the query string, e.g. ?status=todo&page=2.
// Query values always arrive as TEXT ("2"), so schemas use z.coerce to turn
// them into numbers. In Express 5, req.query can't be replaced, so the cleaned
// values are stored in req.validatedQuery instead.
function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      return res.status(400).json({
        status: "error",
        code: "VALIDATION_ERROR",
        message: "Invalid query parameter",
        errors: formatIssues(result.error.issues)
      });
    }

    req.validatedQuery = result.data;
    return next();
  };
}

module.exports = { validateBody, validateParams, validateQuery };