function notFound(req, res) {
  res.status(404).json({
    status: "error",
    message: `Route ${req.method} ${req.originalUrl} not found`
  });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

    console.error(`[${req.id}] Unhandled gateway error:`, err);

  return res.status(500).json({
    status: "error",
    message: "Internal server error"
  });
}

module.exports = { notFound, errorHandler };