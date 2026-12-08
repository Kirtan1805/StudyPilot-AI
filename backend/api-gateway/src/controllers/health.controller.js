const { services } = require("../config/services");

// Liveness: is the gateway process alive?
const getHealth = (req, res) => {
  res.json({
    status: "ok",
    service: "api-gateway"
  });
};

// Ask one service whether it is ready (2-second limit).
async function checkService(service) {
  try {
    const response = await fetch(`${service.url}/ready`, {
      signal: AbortSignal.timeout(2000)
    });

    return { name: service.name, status: response.ok ? "ok" : "error" };
  } catch {
    return { name: service.name, status: "unreachable" };
  }
}

// Readiness: are ALL services behind the gateway ready?
const getReadiness = async (req, res) => {
  // Check every service at the same time, not one after another.
  const results = await Promise.all(services.map(checkService));
  const allReady = results.every((result) => result.status === "ok");

  res.status(allReady ? 200 : 503).json({
    status: allReady ? "ok" : "error",
    service: "api-gateway",
    dependencies: results
  });
};

module.exports = {
  getHealth,
  getReadiness
};