function errorHandler(err, req, res, next) {
  const isDev = process.env.NODE_ENV === 'development';

  // Log server errors
  if (!err.statusCode || err.statusCode >= 500) {
    console.error('[Error]', err.message, isDev ? err.stack : '');
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode < 500 ? err.message : isDev ? err.message : 'Internal server error';

  res.status(statusCode).json({ error: message });
}

function createError(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

module.exports = errorHandler;
module.exports.createError = createError;
