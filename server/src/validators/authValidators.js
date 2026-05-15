const Joi = require('joi');

const signupSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30).required(),
  password: Joi.string().min(8).max(128).required(),
  gender: Joi.string().valid('male', 'female').required(),
  interestedIn: Joi.string().valid('male', 'female', 'both').required(),
  bio: Joi.string().max(280).allow('').optional(),
  interests: Joi.array().items(Joi.string().trim().max(30)).optional(),
  avatarUrl: Joi.string().uri().allow('').optional(),
});

const loginSchema = Joi.object({
  username: Joi.string().required(),
  password: Joi.string().required(),
});

module.exports = { signupSchema, loginSchema };
