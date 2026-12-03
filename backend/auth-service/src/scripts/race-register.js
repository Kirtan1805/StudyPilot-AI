// Sends 3 sign-up requests with the SAME email at the SAME moment.
// Correct result: one 201 (created) and two 409 (already registered).
const email = `race-${Date.now()}@studypilot.com`;
const body = JSON.stringify({ email, password: "password123" });

function register() {
  return fetch("http://localhost:5001/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body
  }).then((response) => response.status);
}

Promise.all([register(), register(), register()])
  .then((statuses) => console.log(`Email: ${email}\nStatus codes:`, statuses))
  .catch((error) => console.error("Request failed:", error.message));