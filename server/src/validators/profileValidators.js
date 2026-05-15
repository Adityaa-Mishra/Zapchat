const Joi = require('joi');

const updateProfileSchema = Joi.object({
  bio: Joi.string().max(280).optional(),
  interests: Joi.array().items(Joi.string().trim().max(30)).optional(),
  avatarUrl: Joi.string().uri().allow('').optional(),
  interestedIn: Joi.string().valid('male', 'female', 'both').optional(),
});

module.exports = { updateProfileSchema };
