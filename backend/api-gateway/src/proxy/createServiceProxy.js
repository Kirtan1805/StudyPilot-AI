const { createProxyMiddleware } = require("http-proxy-middleware");

// Identity headers that ONLY the gateway may set. Anything a client sends
// with these names is removed, so nobody can pretend to be another user.
const TRUSTED_HEADERS = ["x-user-id", "x-user-email", "x-internal-secret"];

function createServiceProxy({ name, url }) {
  return createProxyMiddleware({
    target: url,          // where to forward, e.g. http://localhost:5001
    changeOrigin: true,   // set the Host header to the target's host
    proxyTimeout: 10000,  // give up if the service doesn't answer within 10 s

    on: {
      // Runs just before the request is sent to the service.
      proxyReq: (proxyReq, req) => {
        // 1. Strip identity headers sent by the client (they could be forged).
        for (const header of TRUSTED_HEADERS) {
          proxyReq.removeHeader(header);
        }

        // 2. Real client IP and request ID (always overwritten, never appended).
        proxyReq.setHeader("X-Forwarded-For", req.ip);
        proxyReq.setHeader("X-Request-Id", req.id);

        // 3. Prove to the service that this request came through the gateway.
        proxyReq.setHeader("X-Internal-Secret", process.env.INTERNAL_API_SECRET);

        // 4. If the gateway verified a token, tell the service who the user is.
        if (req.user) {
          proxyReq.setHeader("X-User-Id", req.user.id);
          proxyReq.setHeader("X-User-Email", req.user.email);
        }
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