// Every backend service the gateway knows about.
// To add a service later: add one entry here (and its URL to .env).
const services = [
  {
    name: "auth-service",
    prefix: "/api/auth",              // requests starting with this…
    url: process.env.AUTH_SERVICE_URL // …are forwarded here
  }
];

module.exports = { services };