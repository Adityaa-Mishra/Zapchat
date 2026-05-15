const ActiveQueue = require('../models/ActiveQueue');

const queueMap = new Map();
const queueTimers = new Map();
const queueTimeoutMs = 5 * 60 * 1000;

const normalizePreference = (value) => value?.toLowerCase();

const clearQueueTimer = (socketId) => {
  const timer = queueTimers.get(socketId);
  if (timer) {
    clearTimeout(timer);
    queueTimers.delete(socketId);
  }
};

const scheduleQueueExpiry = (socketId, onTimeout) => {
  clearQueueTimer(socketId);

  const timer = setTimeout(async () => {
    queueTimers.delete(socketId);
    if (!queueMap.has(socketId)) return;
    await removeFromQueue(socketId).catch(() => null);
    onTimeout(socketId);
  }, queueTimeoutMs);

  queueTimers.set(socketId, timer);
};

const isMatchCompatible = (first, second) => {
  const firstAccepts = first.preferredGender === 'both' || first.preferredGender === second.gender;
  const secondAccepts = second.preferredGender === 'both' || second.preferredGender === first.gender;
  return firstAccepts && secondAccepts;
};

const isHumanMatch = (first, second) => {
  if (first.isGuest !== second.isGuest) return false;
  return true;
};

const removeFromQueue = async (socketId) => {
  queueMap.delete(socketId);
  clearQueueTimer(socketId);
  await ActiveQueue.deleteOne({ socketId }).catch(() => null);
};

const getActiveEntry = (socketId) => queueMap.get(socketId);

const clearQueue = async () => {
  queueMap.clear();
  await ActiveQueue.deleteMany({});
};

const addToQueue = async ({ socket, gender, preferredGender }) => {
  const socketId = socket.id;
  if (queueMap.has(socketId)) {
    return { status: 'already_in_queue' };
  }

  const entry = {
    socketId,
    userId: socket.data.isGuest ? undefined : socket.data.user?._id,
    isGuest: socket.data.isGuest,
    gender: normalizePreference(gender || socket.data.user.gender),
    preferredGender: normalizePreference(preferredGender || socket.data.user.interestedIn),
    username: socket.data.user.username || 'Guest',
    avatarUrl: socket.data.user.avatarUrl || '',
    joinedAt: new Date(),
  };

  queueMap.set(socketId, entry);
  await ActiveQueue.findOneAndUpdate({ socketId }, entry, { upsert: true, new: true, setDefaultsOnInsert: true });

  const match = findMatch(entry);
  return { status: 'queued', entry, match };
};

const findMatch = (entry) => {
  for (const candidate of queueMap.values()) {
    if (candidate.socketId === entry.socketId) continue;
    if (candidate.userId && entry.userId && String(candidate.userId) === String(entry.userId)) continue;
    if (!isHumanMatch(entry, candidate)) continue;
    if (!isMatchCompatible(entry, candidate)) continue;
    if (!isMatchCompatible(candidate, entry)) continue;
    return candidate;
  }
  return null;
};

const matchPair = async (firstSocket, secondSocket) => {
  await removeFromQueue(firstSocket.id);
  await removeFromQueue(secondSocket.id);
  return {
    first: queueMap.get(firstSocket.id) || null,
    second: queueMap.get(secondSocket.id) || null,
  };
};

module.exports = { addToQueue, removeFromQueue, getActiveEntry, findMatch, clearQueue, isMatchCompatible, scheduleQueueExpiry };
