const { validationResult } = require('express-validator');

function handleValidation(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const details = result.array({ onlyFirstError: true }).map((err) => ({
    field: /** @type {any} */ (err).path || /** @type {any} */ (err).param || 'body',
    message: err.msg
  }));

  return res.status(400).json({
    error: {
      code: 'VALIDATION_ERROR',
      message: details[0]?.message || 'Invalid request data.',
      details
    }
  });
}

module.exports = { handleValidation };
