function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      const error = new Error("You do not have permission to access this resource.");
      error.status = 403;
      return next(error);
    }

    return next();
  };
}

module.exports = requireRole;
