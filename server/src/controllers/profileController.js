const createError = require('http-errors');
const User = require('../models/User');

const getCurrentProfile = async (req, res, next) => {
  try {
    res.json({ status: 'success', data: { profile: req.user.toPublicJSON() } });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const updates = req.body;
    if (updates.gender) {
      throw createError(400, 'Gender cannot be updated once set');
    }

    const allowed = ['bio', 'interests', 'avatarUrl', 'interestedIn'];
    const payload = {};
    allowed.forEach((field) => {
      if (updates[field] !== undefined) payload[field] = updates[field];
    });

    const user = await User.findByIdAndUpdate(req.user._id, payload, {
      new: true,
      runValidators: true,
    });

    res.json({ status: 'success', data: { profile: user.toPublicJSON() } });
  } catch (error) {
    next(error);
  }
};

const getProfileById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      throw createError(404, 'User not found');
    }
    res.json({ status: 'success', data: { profile: user.toPublicJSON() } });
  } catch (error) {
    next(error);
  }
};

module.exports = { getCurrentProfile, updateProfile, getProfileById };
