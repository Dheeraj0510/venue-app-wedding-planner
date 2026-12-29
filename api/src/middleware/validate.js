function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const message = result.error.issues[0]?.message || "Invalid request body.";
      const error = new Error(message);
      error.status = 400;
      return next(error);
    }

    req.body = result.data;
    return next();
  };
}

function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const message = result.error.issues[0]?.message || "Invalid query parameters.";
      const error = new Error(message);
      error.status = 400;
      return next(error);
    }

    req.query = result.data;
    return next();
  };
}

module.exports = validate;
module.exports.validateQuery = validateQuery;
