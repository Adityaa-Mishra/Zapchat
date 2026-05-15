const notFoundHandler = (req, res, next) => {
  res.status(404).json({ status: 'error', message: 'Route not found' });
};

const errorHandler = (err, req, res, next) => {
  const statusCode = err.status || 500;
  const payload = {
    status: 'error',
    message: err.message || 'Internal server error',
  };

  if (process.env.NODE_ENV !== 'production') {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
};

module.exports = { notFoundHandler, errorHandler };
