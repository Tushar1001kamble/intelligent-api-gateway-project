const winston = require('winston');

/**
 * Global error handling middleware
 * Must be the last middleware in the stack
 */
const errorHandler = (err, req, res, next) => {
  // Log the error
  if (global.logger) {
    global.logger.error('Error occurred:', {
      error: err.message,
      stack: err.stack,
      url: req.url,
      method: req.method,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      timestamp: new Date().toISOString()
    });
  } else {
    console.error('Error occurred:', err);
  }

  // Default error response
  let statusCode = 500;
  let errorResponse = {
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
      timestamp: new Date().toISOString()
    }
  };

  // Handle specific error types
  if (err.name === 'ValidationError') {
    statusCode = 400;
    errorResponse.error.code = 'VALIDATION_ERROR';
    errorResponse.error.message = 'Invalid request data';
    errorResponse.error.details = err.errors || err.message;
  } else if (err.name === 'SequelizeValidationError') {
    statusCode = 400;
    errorResponse.error.code = 'DATABASE_VALIDATION_ERROR';
    errorResponse.error.message = 'Database validation failed';
    errorResponse.error.details = err.errors.map(e => ({
      field: e.path,
      message: e.message
    }));
  } else if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409;
    errorResponse.error.code = 'DUPLICATE_ENTRY';
    errorResponse.error.message = 'Resource already exists';
    errorResponse.error.details = err.errors.map(e => ({
      field: e.path,
      message: e.message
    }));
  } else if (err.name === 'SequelizeForeignKeyConstraintError') {
    statusCode = 400;
    errorResponse.error.code = 'FOREIGN_KEY_CONSTRAINT';
    errorResponse.error.message = 'Invalid reference to related resource';
  } else if (err.name === 'SequelizeConnectionError') {
    statusCode = 503;
    errorResponse.error.code = 'DATABASE_CONNECTION_ERROR';
    errorResponse.error.message = 'Database connection failed';
  } else if (err.status || err.statusCode) {
    // Handle HTTP errors
    statusCode = err.status || err.statusCode;
    errorResponse.error.code = err.code || 'HTTP_ERROR';
    errorResponse.error.message = err.message || 'HTTP error occurred';
  } else if (err.message) {
    // Handle custom errors with messages
    errorResponse.error.message = err.message;
  }

  // Don't expose internal errors in production
  if (process.env.NODE_ENV === 'production' && statusCode === 500) {
    errorResponse.error.message = 'Internal server error';
    delete errorResponse.error.details;
  }

  // Send error response
  res.status(statusCode).json(errorResponse);
};

module.exports = errorHandler;