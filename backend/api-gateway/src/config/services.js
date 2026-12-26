// Every backend service the gateway knows about.
// To add a service: add one entry here (and its URL to .env).
const services = [
  {
    name: "auth-service",
    prefix: "/api/auth",               // requests starting with this…
    url: process.env.AUTH_SERVICE_URL, // …are forwarded here
    requiresAuth: false                // login/register must work WITHOUT a token
  },
  {
    name: "student-academic-service",
    prefix: "/api/academic",
    url: process.env.STUDENT_SERVICE_URL,
    requiresAuth: true                 // the gateway rejects requests without a valid token
  },
  {
    name: "learning-service",
    prefix: "/api/learning",
    url: process.env.LEARNING_SERVICE_URL,
    requiresAuth: true
  }
];

module.exports = { services };