const CallHistory = require('../models/CallHistory');

const createCallHistory = async ({ roomId, caller, receiver, callerGender, receiverGender }) => {
  return CallHistory.create({
    roomId,
    caller: caller?.isGuest ? undefined : caller?._id,
    receiver: receiver?.isGuest ? undefined : receiver?._id,
    callerGender: caller?.gender || 'guest',
    receiverGender: receiver?.gender || 'guest',
  });
};

const endCallHistory = async (callHistoryId) => {
  if (!callHistoryId) return null;
  const record = await CallHistory.findById(callHistoryId);
  if (!record || record.status !== 'active') return null;
  record.endedAt = new Date();
  record.durationSeconds = Math.max(0, Math.floor((record.endedAt - record.startedAt) / 1000));
  record.status = 'completed';
  await record.save();
  return record;
};

const updateMessageCount = async (roomId) => {
  if (!roomId) return null;
  return CallHistory.findOneAndUpdate(
    { roomId, status: 'active' },
    { $inc: { messagesCount: 1 } },
    { new: true }
  );
};

module.exports = { createCallHistory, endCallHistory, updateMessageCount };
