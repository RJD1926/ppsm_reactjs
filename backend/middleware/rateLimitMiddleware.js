/**
 * In-memory Rate Limiting Middleware for sensitive authentication and verification routes.
 * Limits the number of requests from a specific IP address within a rolling time window.
 */

const createRateLimiter = (options = {}) => {
  const windowMs = options.windowMs || 15 * 60 * 1000; // Default 15 minutes
  const maxRequests = options.max || 100; // Default 100 requests per window
  const message = options.message || 'Too many requests from this IP address. Please try again later.';

  const ipRequestCounts = new Map();

  // Cleanup expired windows every 5 minutes
  setInterval(() => {
    const now = Date.now();
    for (const [ip, record] of ipRequestCounts.entries()) {
      if (now - record.startTime > windowMs) {
        ipRequestCounts.delete(ip);
      }
    }
  }, 5 * 60 * 1000).unref();

  return (req, res, next) => {
    // Skip rate limiting in automated test environment to ensure deterministic test runs
    if (process.env.NODE_ENV === 'test') {
      return next();
    }

    const clientIp = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown-ip';
    const now = Date.now();

    const record = ipRequestCounts.get(clientIp);

    if (!record || now - record.startTime > windowMs) {
      ipRequestCounts.set(clientIp, {
        startTime: now,
        count: 1
      });
      return next();
    }

    record.count++;

    if (record.count > maxRequests) {
      return res.status(429).json({
        success: false,
        message: message,
        retryAfterSeconds: Math.ceil((record.startTime + windowMs - now) / 1000)
      });
    }

    next();
  };
};

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many authentication attempts from this IP address. Please wait 15 minutes before retrying.'
});

const verificationRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: 'Too many verification attempts from this IP address. Please wait a few minutes before retrying.'
});

module.exports = {
  createRateLimiter,
  authRateLimiter,
  verificationRateLimiter
};
