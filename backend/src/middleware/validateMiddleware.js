const ApiError = require('../utils/ApiError');

const validate = (schema, source = 'body') => (req, _res, next) => {
  const parsed = schema.safeParse(req[source]);
  if (!parsed.success) {
    const fieldErrors = parsed.error.issues.map((issue) => ({
      field: issue.path.join('.') || source,
      message: issue.message,
    }));
    return next(new ApiError(400, fieldErrors[0]?.message || 'Validation failed', fieldErrors));
  }
  req[source] = parsed.data;
  return next();
};

module.exports = validate;
