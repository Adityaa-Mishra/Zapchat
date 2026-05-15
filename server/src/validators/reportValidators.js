const Joi = require('joi');

const createReportSchema = Joi.object({
  reportedUserId: Joi.string().hex().length(24).required(),
  reason: Joi.string().min(10).max(280).required(),
});

module.exports = { createReportSchema };
