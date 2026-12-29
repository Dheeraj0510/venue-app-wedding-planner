function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) {
    console.error(error);
  }

  return res.status(status).json({
    success: false,
    message: status >= 500 ? "An unexpected error occurred." : error.message
  });
}

module.exports = errorHandler;
