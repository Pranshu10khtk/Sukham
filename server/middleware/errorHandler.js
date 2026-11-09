/**
 * 404 Not Found Middleware
 */
const notFoundHandler = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

/**
 * Global Error Handling Middleware
 * Prevents leaking internal stack traces or connection strings in production
 */
const errorHandler = (err, req, res, next) => {
  const statusCode = res.statusCode && res.statusCode >= 400 ? res.statusCode : (err.statusCode || 500);

  if (statusCode >= 500) {
    console.error(`[Sukham API Error] ${req.method} ${req.originalUrl}:`, err.stack || err.message || err);
  }

  // For 500 errors in non-dev, provide safe message
  const isDev = process.env.NODE_ENV === 'development';
  const message = statusCode === 500 && !isDev
    ? 'An unexpected error occurred. Please try again later.'
    : err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message,
    ...(isDev && { stack: err.stack }),
  });
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
