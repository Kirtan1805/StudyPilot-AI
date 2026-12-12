// An error we create ON PURPOSE (not a bug). The error handler sends its
// status, code and message to the client as they are.
function createHttpError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  error.expose = true; // safe to show to the client
  return error;
}

module.exports = { createHttpError };