const createError = require('http-errors');
const Report = require('../models/Report');
const User = require('../models/User');

const createReport = async (req, res, next) => {
  try {
    const { reportedUserId, reason } = req.body;
    if (String(reportedUserId) === String(req.user._id)) {
      throw createError(400, 'Cannot report yourself');
    }

    const target = await User.findById(reportedUserId);
    if (!target) {
      throw createError(404, 'Reported user not found');
    }

    const existing = await Report.findOne({ reporter: req.user._id, reportedUser: reportedUserId });
    if (existing) {
      throw createError(409, 'You have already reported this user');
    }

    const report = await Report.create({ reporter: req.user._id, reportedUser: reportedUserId, reason });
    res.status(201).json({ status: 'success', data: report });
  } catch (error) {
    next(error);
  }
};

const getReports = async (req, res, next) => {
  try {
    const reports = await Report.find({ reporter: req.user._id })
      .populate('reportedUser', 'username gender avatarUrl')
      .sort({ createdAt: -1 });
    res.json({ status: 'success', data: reports });
  } catch (error) {
    next(error);
  }
};

module.exports = { createReport, getReports };
