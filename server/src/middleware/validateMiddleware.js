const createError = require('http-errors');

const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error } = schema.validate(req[property], { abortEarly: false, stripUnknown: true });
    if (error) {
      const details = error.details.map((detail) => detail.message).join(', ');
      return next(createError(400, details));
    }
    next();
  };
};

module.exports = { validate };
