const notFound = (req, res, next) => {
  res.status(404);
  next(new Error(`Route not found: ${req.originalUrl}`));
};

// Translate any thrown error into a correct HTTP status + a safe message.
const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  let status = err.status || err.statusCode || (res.statusCode !== 200 ? res.statusCode : 500);
  let message = err.message;

  if (err.name === 'CastError') {
    status = 400; message = 'Invalid identifier or value supplied';
  } else if (err.name === 'ValidationError') {
    status = 400; message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.code === 11000) {
    status = 409; message = 'A record with the same unique value already exists';
  } else if (err.type === 'entity.parse.failed') {
    status = 400; message = 'Malformed JSON body';
  } else if (err.type === 'entity.too.large') {
    status = 413; message = 'Request body too large';
  }

  if (status >= 500) console.error(err);
  res.status(status).json({
    message: status >= 500 && process.env.NODE_ENV === 'production' ? 'Internal server error' : message,
    stack: process.env.NODE_ENV === 'development' && status >= 500 ? err.stack : undefined,
  });
};

module.exports = { notFound, errorHandler };
