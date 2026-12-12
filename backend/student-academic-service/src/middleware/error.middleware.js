// Runs when no route matched the request.
function notFound(req, res) {
  res.status(404).json({
    status: "error",
    message: `Route ${req.method} ${req.originalUrl} not found`
  });
}

// Express recognises an error handler by its FOUR parameters.
// It runs whenever an error is thrown or passed to next(error).
function errorHandler(err, req, res, next) {
  // If a response was already started, let Express close the connection.
  if (res.headersSent) {
    return next(err);
  }

  // The client sent broken JSON, e.g. {"email": "samy@
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      status: "error",
      message: "Invalid JSON in request body"
    });
  }

  // The client sent a body larger than the allowed limit.
  if (err.type === "entity.too.large") {
    return res.status(413).json({
      status: "error",
      message: "Request body is too large"
    });
  }
  // Errors we created on purpose (see utils/httpError.js): safe to show.
  if (err.expose && err.statusCode) {
    return res.status(err.statusCode).json({
      status: "error",
      code: err.code,
      message: err.message
    });
  }
  // Anything else is an unexpected bug: log the details for us,
  // but send the client a safe, generic message.
  console.error(`[${req.id}] Unhandled error:`, err);

  return res.status(500).json({
    status: "error",
    message: "Internal server error"
  });
}

module.exports = { notFound, errorHandler };
