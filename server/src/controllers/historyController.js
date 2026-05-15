const createError = require('http-errors');
const CallHistory = require('../models/CallHistory');

const getHistory = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 50);
    const skip = (page - 1) * limit;

    const filter = {
      $or: [{ caller: req.user._id }, { receiver: req.user._id }],
    };

    const [history, total] = await Promise.all([
      CallHistory.find(filter)
        .sort({ startedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      CallHistory.countDocuments(filter),
    ]);

    res.json({
      status: 'success',
      data: {
        page,
        limit,
        total,
        items: history,
      },
    });
  } catch (error) {
    next(error);
  }
};

const deleteHistory = async (req, res, next) => {
  try {
    const record = await CallHistory.findById(req.params.id);
    if (!record) {
      throw createError(404, 'History item not found');
    }
    const ownerIds = [String(record.caller), String(record.receiver)];
    if (!ownerIds.includes(String(req.user._id))) {
      throw createError(403, 'Permission denied');
    }
    await record.deleteOne();
    res.json({ status: 'success', message: 'History item removed' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getHistory, deleteHistory };
