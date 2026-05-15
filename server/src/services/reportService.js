const createError = require('http-errors');
const Report = require('../models/Report');
const User = require('../models/User');

const createReport = async ({ reporterId, reportedUserId, reason }) => {
  if (String(reporterId) === String(reportedUserId)) {
    throw createError(400, 'Cannot report yourself');
  }

  const reported = await User.findById(reportedUserId);
  if (!reported) {
    throw createError(404, 'Reported user not found');
  }

  const existing = await Report.findOne({ reporter: reporterId, reportedUser: reportedUserId });
  if (existing) {
    throw createError(409, 'You have already reported this user');
  }

  return Report.create({ reporter: reporterId, reportedUser: reportedUserId, reason });
};

module.exports = { createReport };
