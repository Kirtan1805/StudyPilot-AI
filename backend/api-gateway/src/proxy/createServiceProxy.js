const { createProxyMiddleware } = require("http-proxy-middleware");

function createServiceProxy({ name, url }) {
  return createProxyMiddleware({
    target: url,          // where to forward, e.g. http://localhost:5001
    changeOrigin: true,   // set the Host header to the target's host
    proxyTimeout: 10000,  // give up if the service doesn't answer within 10 s

    on: {
      // Runs just before the request is sent to the service.
      proxyReq: (proxyReq, req) => {
        // Tell the service who the REAL client is. We OVERWRITE the header
        // (never append to it), so a client can't fake its IP by sending
        // its own X-Forwarded-For header to dodge rate limits.
        proxyReq.setHeader("X-Forwarded-For", req.ip);
        proxyReq.setHeader("X-Request-Id", req.id);
      },

      // Runs if the service is down, unreachable or too slow.
      error: (error, req, res) => {
            console.error(`[${req.id}] ${name} request failed:`, error.code || error.message);

        if (res.headersSent) {
          res.end();
          return;
        }

        res.status(503).json({
          status: "error",
          code: "SERVICE_UNAVAILABLE",
          message: `${name} is unavailable. Please try again later.`
        });
      }
    }
  });
}

module.exports = { createServiceProxy };