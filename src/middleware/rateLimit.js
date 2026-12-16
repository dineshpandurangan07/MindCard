const rateLimit = /** @type {any} */ (require('express-rate-limit'));

const authPostLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  // Rate limit POST only on auth endpoints as required
  skip: (req) => req.method !== 'POST',
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many authentication attempts. Please wait 15 minutes and try again.'
    }
  }
});

const assistantLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many assistant requests. Please pause for a moment and try again.'
    }
  }
});

module.exports = { authPostLimiter, assistantLimiter };
