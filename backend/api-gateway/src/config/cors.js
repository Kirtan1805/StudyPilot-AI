// Turn "http://a.com, http://b.com" into ["http://a.com", "http://b.com"].
const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    // No Origin header = not a browser (Postman, curl, server-to-server): allow.
    // An origin on our list: allow.
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    // Anyone else: send no CORS headers, so the browser blocks the response.
    return callback(null, false);
  },
  credentials: true,                                        // allow cookies (needed later)
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 600                                               // browsers cache the preflight answer for 10 min
};

module.exports = { corsOptions };