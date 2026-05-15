const { authenticateSocket } = require('../middleware/socketAuth');
const { addToQueue, removeFromQueue, findMatch, scheduleQueueExpiry } = require('../services/matchmakingService');
const { createCallHistory, endCallHistory, updateMessageCount } = require('../services/callHistoryService');
const { createReport } = require('../services/reportService');
const { buildPublicProfile, roomName } = require('../utils/socketUtils');

const socketHandler = (io) => {
  io.use(authenticateSocket);

  const reportCooldown = new Map();

  io.on('connection', (socket) => {
    socket.data.currentRoomId = null;
    socket.data.partnerSocketId = null;
    socket.data.callHistoryId = null;

    const getPartner = () => {
      if (!socket.data.partnerSocketId) return null;
      return io.sockets.sockets.get(socket.data.partnerSocketId) || null;
    };

    const canReport = (reporterId) => {
      const last = reportCooldown.get(reporterId) || 0;
      if (Date.now() - last < 30 * 1000) {
        return false;
      }
      reportCooldown.set(reporterId, Date.now());
      return true;
    };

    const cleanupSession = async (emitPeer = true) => {
      const partner = getPartner();
      const room = socket.data.currentRoomId;

      if (partner) {
        partner.emit('peerDisconnected', { roomId: room });
        partner.data.partnerSocketId = null;
        partner.data.currentRoomId = null;
        partner.data.callHistoryId = null;
       if (room) {
          partner.leave(room);
        }
      }

      if (socket.data.callHistoryId) {
        await endCallHistory(socket.data.callHistoryId).catch(() => null);
      }

      if (room) {
        socket.leave(room);
      }

      socket.data.currentRoomId = null;
      socket.data.partnerSocketId = null;
      socket.data.callHistoryId = null;
    };

    const scheduleNoPartnerTimeout = () => {
      scheduleQueueExpiry(socket.id, (socketId) => {
        if (socket.connected && !socket.data.currentRoomId) {
          socket.emit('noUsersOnline', { message: 'No one is available to match right now. Please try again later.' });
        }
      });
    };

    const findValidMatch = async (entry) => {
      let match = findMatch(entry);
      while (match) {
        const partnerSocket = io.sockets.sockets.get(match.socketId);
        if (!partnerSocket || partnerSocket.disconnected || partnerSocket.data.currentRoomId) {
          await removeFromQueue(match.socketId).catch(() => null);
          match = findMatch(entry);
          continue;
        }
        return partnerSocket;
      }
      return null;
    };

    const joinMatchmaking = async (payload) => {
      const { gender, preferredGender } = payload || {};
      const result = await addToQueue({ socket, gender, preferredGender });
      if (result.status === 'already_in_queue') {
        socket.emit('queueStatus', { message: 'Already waiting for a partner' });
        return;
      }

      const partnerSocket = await findValidMatch(result.entry);
      if (partnerSocket) {
        await removeFromQueue(socket.id);
        await removeFromQueue(partnerSocket.id);

        const roomId = roomName(socket, partnerSocket);
        socket.join(roomId);
        partnerSocket.join(roomId);
        socket.data.currentRoomId = roomId;
        partnerSocket.data.currentRoomId = roomId;
        socket.data.partnerSocketId = partnerSocket.id;
        partnerSocket.data.partnerSocketId = socket.id;

        socket.emit('matchFound', {
          roomId,
          peer: {
            ...buildPublicProfile(partnerSocket.data.user),
            socketId: partnerSocket.id,
          },
        });
        partnerSocket.emit('matchFound', {
          roomId,
          peer: {
            ...buildPublicProfile(socket.data.user),
            socketId: socket.id,
          },
        });
      } else {
        socket.emit('queueStatus', { message: 'Waiting for a partner' });
        scheduleNoPartnerTimeout();
      }
    };

    const forwardToPartner = (eventName, data) => {
      const partner = getPartner();
      if (!partner) return;
      partner.emit(eventName, data);
    };

    socket.on('joinQueue', async ({ gender, preferredGender }) => {
      try {
        await joinMatchmaking({ gender, preferredGender });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('callStarted', async ({ roomId }) => {
      try {
        if (!socket.data.currentRoomId || socket.data.currentRoomId !== roomId) {
          return socket.emit('error', { message: 'Invalid room state for call start' });
        }

        if (!socket.data.callHistoryId) {
          const partner = getPartner();
          if (!partner) {
            return socket.emit('error', { message: 'Partner not connected' });
          }

          const history = await createCallHistory({
            roomId,
            caller: socket.data.user,
            receiver: partner.data.user,
            callerGender: socket.data.user.gender,
            receiverGender: partner.data.user.gender,
          });

          socket.data.callHistoryId = history._id;
          partner.data.callHistoryId = history._id;
        }

        forwardToPartner('callStarted', { roomId });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('offer', ({ roomId, offer }) => {
      if (!socket.data.currentRoomId || socket.data.currentRoomId !== roomId) return;
      forwardToPartner('offer', { offer, roomId });
    });

    socket.on('answer', ({ roomId, answer }) => {
      if (!socket.data.currentRoomId || socket.data.currentRoomId !== roomId) return;
      forwardToPartner('answer', { answer, roomId });
    });

    socket.on('iceCandidate', ({ roomId, candidate }) => {
      if (!socket.data.currentRoomId || socket.data.currentRoomId !== roomId) return;
      forwardToPartner('iceCandidate', { candidate, roomId });
    });

    socket.on('cameraToggle', ({ roomId, enabled }) => {
      if (!socket.data.currentRoomId || socket.data.currentRoomId !== roomId) return;
      forwardToPartner('cameraToggle', { enabled, roomId });
    });

    socket.on('micToggle', ({ roomId, enabled }) => {
      if (!socket.data.currentRoomId || socket.data.currentRoomId !== roomId) return;
      forwardToPartner('micToggle', { enabled, roomId });
    });

    socket.on('switchCamera', ({ roomId, camera }) => {
      if (!socket.data.currentRoomId || socket.data.currentRoomId !== roomId) return;
      forwardToPartner('switchCamera', { camera, roomId });
    });

    socket.on('sendMessage', async ({ roomId, text }) => {
      if (!socket.data.currentRoomId || socket.data.currentRoomId !== roomId) return;
      if (!text || typeof text !== 'string') return;

      await updateMessageCount(roomId).catch(() => null);
      const message = {
        sender: buildPublicProfile(socket.data.user),
        senderSocketId: socket.id,
        text,
        createdAt: new Date(),
      };
      io.to(roomId).emit('message', message);
    });

    socket.on('typing', ({ roomId, isTyping }) => {
      if (!socket.data.currentRoomId || socket.data.currentRoomId !== roomId) return;
      forwardToPartner('typing', { isTyping, roomId });
    });

    socket.on('callEnded', async ({ roomId }) => {
      if (socket.data.currentRoomId !== roomId) return;
      forwardToPartner('callEnded', { roomId });
      await cleanupSession();
    });

    socket.on('nextUser', async () => {
      await cleanupSession();
      await joinMatchmaking({});
    });

    socket.on('reportUser', async ({ reportedUserId, reason }) => {
      try {
        if (!socket.data.user || socket.data.isGuest) {
          return socket.emit('reportResponse', { success: false, message: 'Login required to report a user' });
        }

        if (!canReport(socket.data.user._id.toString())) {
          return socket.emit('reportResponse', { success: false, message: 'Slow down before reporting again' });
        }

        const report = await createReport({ reporterId: socket.data.user._id, reportedUserId, reason });
        socket.emit('reportResponse', { success: true, report });
      } catch (error) {
        socket.emit('reportResponse', { success: false, message: error.message });
      }
    });

    socket.on('disconnect', async () => {
      await removeFromQueue(socket.id).catch(() => null);
      await cleanupSession(false);
    });
  });
};

module.exports = { socketHandler };
