function apiNotFound(req, res) {
  return res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `API route not found: ${req.method} ${req.originalUrl}`
    }
  });
}

function errorHandler(err, req, res, _next) {
  // Privacy-conscious logging: log only method, path, error code/name, never request bodies or PHI
  const safePath = req.originalUrl ? req.originalUrl.split('?')[0] : '/';
  const status = err.statusCode || err.status || 500;

  if (err.code === 11000) {
    return res.status(409).json({
      error: {
        code: 'CONFLICT',
        message: 'A conflicting record already exists.'
      }
    });
  }

  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({
      error: {
        code: 'BAD_REQUEST',
        message: err.name === 'CastError' ? 'Invalid identifier format.' : err.message
      }
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request body.'
      }
    });
  }

  if (status >= 500) {
    console.error(`[MindCare] ${req.method} ${safePath} -> ${status} (${err.code || err.name || 'ERROR'})`);
  }

  return res.status(status).json({
    error: {
      code: err.code || (status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR'),
      message:
        status >= 500
          ? 'An unexpected server error occurred. Please try again later.'
          : err.message || 'Request failed.'
    }
  });
}

module.exports = { apiNotFound, errorHandler };
