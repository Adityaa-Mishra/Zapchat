const jwt = require('jsonwebtoken');
const createError = require('http-errors');
const { env } = require('../config');
const User = require('../models/User');

const signToken = (userId) => jwt.sign({ id: userId }, env.JWT_SECRET, { expiresIn: '7d' });

const signup = async (req, res, next) => {
  try {
    const { username, password, gender, interestedIn, bio, interests, avatarUrl } = req.body;

    const existing = await User.findOne({ username });
    if (existing) {
      throw createError(409, 'Username already in use');
    }

    const user = await User.create({ username, password, gender, interestedIn, bio, interests, avatarUrl });
    const token = signToken(user._id);

    res.status(201).json({ status: 'success', data: { user: user.toPublicJSON(), token } });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      throw createError(401, 'Invalid credentials');
    }

    const token = signToken(user._id);
    res.json({ status: 'success', data: { user: user.toPublicJSON(), token } });
  } catch (error) {
    next(error);
  }
};

const me = async (req, res, next) => {
  try {
    res.json({ status: 'success', data: { user: req.user.toPublicJSON() } });
  } catch (error) {
    next(error);
  }
};

module.exports = { signup, login, me };
