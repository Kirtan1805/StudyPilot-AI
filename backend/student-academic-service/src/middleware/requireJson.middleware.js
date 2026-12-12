// Requests that carry a body (POST, PUT, PATCH) must send it as JSON.
// Without this check, a body sent as plain text is silently ignored by
// express.json(), and the client gets a confusing validation error.
function requireJson(req, res, next) {
  const methodHasBody = ["POST", "PUT", "PATCH"].includes(req.method);

  if (methodHasBody && !req.is("application/json")) {
    return res.status(415).json({
      status: "error",
      code: "UNSUPPORTED_MEDIA_TYPE",
      message: "Send the request body as JSON (Content-Type: application/json)"
    });
  }

  return next();
}

module.exports = { requireJson };