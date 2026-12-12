// Returns a middleware that checks req.body against a zod schema.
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
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join(".") || null,
          message: issue.message
        }))
      });
    }

    req.body = result.data;
    return next();
  };
}

module.exports = { validateBody };