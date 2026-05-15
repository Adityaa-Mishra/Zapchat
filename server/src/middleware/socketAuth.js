const jwt = require('jsonwebtoken');
const createError = require('http-errors');
const { env } = require('../config');
const User = require('../models/User');

const guestProfileFromHandshake = (handshake) => {
  const guest = handshake.auth?.guest || handshake.query?.guest === 'true';
  const gender = handshake.auth?.gender || handshake.query?.gender;
  const preferredGender = handshake.auth?.preferredGender || handshake.query?.preferredGender;

  if (!guest || !gender || !preferredGender) {
    return null;
  }

  const normalizedGender = gender.toLowerCase();
  const normalizedPreferred = preferredGender.toLowerCase();

  if (!['male', 'female'].includes(normalizedGender) || !['male', 'female', 'both'].includes(normalizedPreferred)) {
    return null;
  }

  return {
    isGuest: true,
    userId: `guest_${Math.random().toString(36).slice(2, 11)}`,
    username: 'Guest',
    gender: normalizedGender,
    interestedIn: normalizedPreferred,
  };
};

const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth?.authToken || socket.handshake.query?.authToken;

    if (token) {
      const decoded = jwt.verify(token, env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user) {
        throw createError(401, 'Unauthorized socket connection');
      }
      socket.data.user = user;
      socket.data.isGuest = false;
      return next();
    }

    const guestProfile = guestProfileFromHandshake(socket.handshake);
    if (guestProfile) {
      socket.data.user = guestProfile;
      socket.data.isGuest = true;
      return next();
    }

    next(createError(401, 'Socket authentication failed'));
  } catch (error) {
    next(error);
  }
};

module.exports = { authenticateSocket };
