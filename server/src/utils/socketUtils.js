const buildPublicProfile = (user) => {
  if (!user) return null;
  return {
    id: user._id || user.userId,
    username: user.username || 'Guest',
    gender: user.gender || 'guest',
    interestedIn: user.interestedIn || user.preferredGender,
    avatarUrl: user.avatarUrl || '',
    isGuest: Boolean(user.isGuest),
  };
};

const roomName = (socketA, socketB) => {
  const ids = [socketA.id, socketB.id].sort();
  return `room_${ids[0]}_${ids[1]}`;
};

module.exports = { buildPublicProfile, roomName };
