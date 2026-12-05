// Runs when no route matches the request.
export function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// One place that turns every error into a clear JSON response.
export function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message;

  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON in request body';
  } else if (err.code === 'ER_DUP_ENTRY') {
    status = 409;
    message = 'This record already exists';
  } else if (status === 500) {
    console.error(err);
    message = 'Server error';
  }

  res.status(status).json({ success: false, message });
}