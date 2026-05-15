// ===========================
// VIDEO CALL PAGE
// ===========================

const VideoCallPage = (() => {
  let callTimerInterval = null;
  let callSeconds = 0;
  let currentUser = null;
  let mediaStream = null;
  let facingMode = 'user';
  let socket = null;
  let currentRoomId = null;

  let messageListener = null;
  let peerDisconnectedListener = null;
  let offerListener = null;
  let answerListener = null;
  let iceListener = null;
  let callStartedListener = null;

  let peerConnection = null;
  let pendingIce = [];
  let remoteStream = null;
  const rtcConfig = {
  iceServers: [
    {
      urls: "stun:stun.l.google.com:19302",
    },
    {
      urls: "turn:openrelay.metered.ca:80",
      username: "openrelayproject",
      credential: "openrelayproject",
    },
    {
      urls: "turn:openrelay.metered.ca:443",
      username: "openrelayproject",
      credential: "openrelayproject",
    },
  ],
};

  function init() {
    Router.register('page-videocall', { onEnter, onLeave });
    bindEvents();
    Utils.makeDraggable(document.getElementById('self-video-container'));
  }

  async function onEnter() {
    socket = SocketClient.getSocket();
    currentRoomId = State.currentRoomId || null;
    currentUser = State.currentPeer || null;

    if (!currentUser || !currentRoomId || !socket) {
      Utils.showToast('No active match found');
      Router.navigate('page-gender');
      return;
    }

    setupRemoteUser(currentUser);
    bindSocketEvents();
    startCallTimer();
    clearChat();
    addSystemMessage(`Connected with ${currentUser.username || 'User'}! Say hi 👋`);

    await startCamera();
    await setupPeerConnection();
    socket.emit('callStarted', { roomId: currentRoomId });
  }

  function onLeave() {
    stopCallTimer();
    stopCamera();
    teardownPeerConnection();
    unbindSocketEvents();
    closeChatPanel();

    if (State.gender && currentUser) {
      State.addToHistory({
        name: currentUser.username || 'User',
        avatar: currentUser.avatar || (currentUser.gender === 'female' ? '👩' : currentUser.gender === 'male' ? '👨' : '👤'),
        duration: callSeconds,
        timestamp: new Date(),
        gender: currentUser.gender || 'male'
      });
    }
  }

  function setupRemoteUser(user) {
    const nameEl = document.getElementById('remote-name');
    const avatarEl = document.getElementById('remote-avatar');
    const badgeEl = document.getElementById('call-user-badge');
    const avatarFallback = user.gender === 'female' ? '👩' : user.gender === 'male' ? '👨' : '👤';
    if (nameEl) nameEl.textContent = user.username || 'Connected user';
    if (avatarEl) avatarEl.textContent = user.avatar || avatarFallback;
    if (badgeEl) badgeEl.textContent = `${user.gender ? user.gender.charAt(0).toUpperCase() + user.gender.slice(1) : 'Unknown'}`;
  }

  async function setupPeerConnection() {
    teardownPeerConnection();

    peerConnection = new RTCPeerConnection(rtcConfig);
    pendingIce = [];

    peerConnection.onicecandidate = (event) => {
      if (!event.candidate || !socket || !currentRoomId) return;
      socket.emit('iceCandidate', { roomId: currentRoomId, candidate: event.candidate });
    };

    peerConnection.onconnectionstatechange = () => {
      if (!peerConnection) return;
      if (peerConnection.connectionState === 'failed' || peerConnection.connectionState === 'disconnected') {
        Utils.showToast('Connection lost. Trying again...');
      }
    };

    peerConnection.ontrack = (event) => {
      const remoteVideo = document.getElementById('remote-video');
      const placeholder = document.getElementById('remote-video-placeholder');
      if (!remoteVideo) return;

      // Use the stream from event if available, otherwise create/use persistent remote stream
      if (event.streams && event.streams[0]) {
        remoteStream = event.streams[0];
      } else {
        // For browsers that don't include streams, create a single remote stream and add all tracks
        if (!remoteStream) {
          remoteStream = new MediaStream();
        }
        remoteStream.addTrack(event.track);
      }

      remoteVideo.srcObject = remoteStream;
      remoteVideo.style.display = 'block';
      remoteVideo.play().catch(() => null);
      if (placeholder) placeholder.style.display = 'none';
    };

    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, mediaStream);
      });
    remoteStream = null;

    }
  }

  function teardownPeerConnection() {
    if (peerConnection) {
      peerConnection.onicecandidate = null;
      peerConnection.ontrack = null;
      peerConnection.close();
      peerConnection = null;
    }

    const remoteVideo = document.getElementById('remote-video');
    const placeholder = document.getElementById('remote-video-placeholder');
    if (remoteVideo) {
      remoteVideo.srcObject = null;
      remoteVideo.style.display = 'none';
    }
    if (placeholder) placeholder.style.display = 'flex';
  }

  async function maybeStartOffer() {
    if (!peerConnection || !socket || !currentUser?.socketId) return;
    const shouldOffer = socket.id < currentUser.socketId;
    if (!shouldOffer) return;

    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    socket.emit('offer', { roomId: currentRoomId, offer });
  }

  async function applyPendingIce() {
    if (!peerConnection || !peerConnection.remoteDescription) return;
    while (pendingIce.length) {
      const candidate = pendingIce.shift();
      await peerConnection.addIceCandidate(candidate).catch(() => null);
    }
  }

  function bindSocketEvents() {
    if (!socket) return;

    messageListener = (msg) => {
      if (!msg || !msg.text) return;
      const mine = msg.senderSocketId === socket.id;
      if (!mine) addMessage(msg.text, 'theirs');
    };

    peerDisconnectedListener = () => {
      Utils.showToast('Partner disconnected');
      State.currentRoomId = null;
      State.currentPeer = null;
      Router.navigate('page-gender');
    };

    callStartedListener = async ({ roomId }) => {
      if (roomId !== currentRoomId) return;
      await maybeStartOffer();
    };

    offerListener = async ({ roomId, offer }) => {
      if (roomId !== currentRoomId || !peerConnection || !offer) return;
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);
      socket.emit('answer', { roomId: currentRoomId, answer });
      await applyPendingIce();
    };

    answerListener = async ({ roomId, answer }) => {
      if (roomId !== currentRoomId || !peerConnection || !answer) return;
      await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
      await applyPendingIce();
    };

    iceListener = async ({ roomId, candidate }) => {
      if (roomId !== currentRoomId || !peerConnection || !candidate) return;
      const rtcCandidate = new RTCIceCandidate(candidate);
      if (peerConnection.remoteDescription) {
        await peerConnection.addIceCandidate(rtcCandidate).catch(() => null);
      } else {
        pendingIce.push(rtcCandidate);
      }
    };

    socket.on('message', messageListener);
    socket.on('peerDisconnected', peerDisconnectedListener);
    socket.on('callStarted', callStartedListener);
    socket.on('offer', offerListener);
    socket.on('answer', answerListener);
    socket.on('iceCandidate', iceListener);
  }

  function unbindSocketEvents() {
    if (!socket) return;
    if (messageListener) socket.off('message', messageListener);
    if (peerDisconnectedListener) socket.off('peerDisconnected', peerDisconnectedListener);
    if (callStartedListener) socket.off('callStarted', callStartedListener);
    if (offerListener) socket.off('offer', offerListener);
    if (answerListener) socket.off('answer', answerListener);
    if (iceListener) socket.off('iceCandidate', iceListener);

    messageListener = null;
    peerDisconnectedListener = null;
    callStartedListener = null;
    offerListener = null;
    answerListener = null;
    iceListener = null;
  }

  function startCallTimer() {
    callSeconds = 0;
    updateTimerDisplay();
    callTimerInterval = setInterval(() => {
      callSeconds++;
      updateTimerDisplay();
    }, 1000);
  }

  function stopCallTimer() {
    if (callTimerInterval) {
      clearInterval(callTimerInterval);
      callTimerInterval = null;
    }
  }

  function updateTimerDisplay() {
    const el = document.getElementById('call-timer-display');
    if (el) el.textContent = Utils.formatTime(callSeconds);
  }

  async function startCamera() {
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
        audio: true
      });
      const selfVideo = document.getElementById('self-video');
      if (selfVideo) {
        selfVideo.srcObject = mediaStream;
        selfVideo.style.display = 'block';
        selfVideo.play().catch(() => null);
        document.getElementById('self-video-placeholder').style.display = 'none';
      }
    } catch (err) {
      const selfVideo = document.getElementById('self-video');
      if (selfVideo) selfVideo.style.display = 'none';
      const placeholder = document.getElementById('self-video-placeholder');
      if (placeholder) placeholder.style.display = 'flex';
    }
  }

  function stopCamera() {
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
    const selfVideo = document.getElementById('self-video');
    if (selfVideo) {
      selfVideo.srcObject = null;
      selfVideo.style.display = 'none';
    }
    const placeholder = document.getElementById('self-video-placeholder');
    if (placeholder) placeholder.style.display = 'flex';
  }

  async function switchCamera() {
    if (!peerConnection || !mediaStream) {
      Utils.showToast('No active call');
      return;
    }

    facingMode = facingMode === 'user' ? 'environment' : 'user';
    try {
      // Get new camera stream
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
        audio: false
      });
      const newVideoTrack = newStream.getVideoTracks()[0];
      if (!newVideoTrack) {
        Utils.showToast('Failed to access camera');
        return;
      }

      // Find video sender from peer connection
      const senders = peerConnection.getSenders();
      const videoSenderObj = senders.find(s => s.track && s.track.kind === 'video');

      if (videoSenderObj) {
        // Replace track in peer connection
        await videoSenderObj.replaceTrack(newVideoTrack);
      } else {
        Utils.showToast('No active video track');
        newVideoTrack.stop();
        return;
      }

      // Stop old video tracks
      mediaStream.getVideoTracks().forEach((t) => t.stop());

      // Create new stream with new video + existing audio
      const audioTracks = mediaStream.getAudioTracks();
      const newFullStream = new MediaStream([newVideoTrack, ...audioTracks]);
      mediaStream = newFullStream;

      // Update local preview
      const selfVideo = document.getElementById('self-video');
      if (selfVideo) {
        selfVideo.srcObject = newFullStream;
        selfVideo.play().catch(() => null);
      }

      Utils.showToast(facingMode === 'user' ? '📷 Front camera' : '📷 Rear camera');
    } catch (err) {
      console.error('switchCamera error:', err);
      Utils.showToast('Camera switch failed: ' + err.message);
    }
  }

  function addMessage(text, type = 'mine') {
    const messagesEl = document.getElementById('chat-messages');
    if (!messagesEl) return;

    const bubble = document.createElement('div');
    bubble.className = `chat-bubble ${type}`;
    bubble.innerHTML = `
      ${text}
      <span class="chat-bubble-time">${new Date().toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })}</span>
    `;
    messagesEl.appendChild(bubble);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    if (!State.isChatOpen && type === 'theirs') {
      const chatBtn = document.getElementById('ctrl-chat');
      if (chatBtn) {
        chatBtn.classList.add('active');
        chatBtn.title = 'New message!';
      }
    }
  }

  function addSystemMessage(text) {
    const messagesEl = document.getElementById('chat-messages');
    if (!messagesEl) return;
    const el = document.createElement('div');
    el.style.cssText = 'text-align:center;font-size:13px;font-weight:700;color:#888;padding:8px;';
    el.textContent = text;
    messagesEl.appendChild(el);
  }

  function clearChat() {
    const el = document.getElementById('chat-messages');
    if (el) el.innerHTML = '';
  }

  function toggleChat() {
    State.isChatOpen = !State.isChatOpen;
    const panel = document.getElementById('chat-panel');
    const btn = document.getElementById('ctrl-chat');
    if (panel) panel.classList.toggle('open', State.isChatOpen);
    if (btn) {
      btn.classList.toggle('active', State.isChatOpen);
      btn.title = '';
    }
  }

  function closeChatPanel() {
    State.isChatOpen = false;
    const panel = document.getElementById('chat-panel');
    if (panel) panel.classList.remove('open');
  }

  function toggleMute() {
    State.isMuted = !State.isMuted;
    const btn = document.getElementById('ctrl-mic');
    if (btn) {
      btn.classList.toggle('active', State.isMuted);
      btn.querySelector('.ctrl-icon').textContent = State.isMuted ? '🔇' : '🎙️';
    }
    if (mediaStream) mediaStream.getAudioTracks().forEach((t) => (t.enabled = !State.isMuted));
    if (socket && currentRoomId) socket.emit('micToggle', { roomId: currentRoomId, enabled: !State.isMuted });
    Utils.showToast(State.isMuted ? 'Muted' : 'Unmuted');
  }

  function toggleCamera() {
    State.isCameraOff = !State.isCameraOff;
    const btn = document.getElementById('ctrl-cam');
    if (btn) {
      btn.classList.toggle('active', State.isCameraOff);
      btn.querySelector('.ctrl-icon').textContent = State.isCameraOff ? '📷' : '📹';
    }
    if (mediaStream) mediaStream.getVideoTracks().forEach((t) => (t.enabled = !State.isCameraOff));
    if (socket && currentRoomId) socket.emit('cameraToggle', { roomId: currentRoomId, enabled: !State.isCameraOff });
    const overlay = document.getElementById('self-cam-off');
    if (overlay) overlay.style.display = State.isCameraOff ? 'flex' : 'none';
    Utils.showToast(State.isCameraOff ? 'Camera off' : 'Camera on');
  }

  function endCall() {
    if (socket && currentRoomId) socket.emit('callEnded', { roomId: currentRoomId });
    State.currentRoomId = null;
    State.currentPeer = null;
    Router.navigate('page-landing');
    Utils.showToast('Call ended');
  }

  function nextUser() {
    stopCallTimer();
    if (socket) socket.emit('nextUser');
    State.currentRoomId = null;
    State.currentPeer = null;
    Router.navigate('page-searching');
    Utils.showToast('? Finding next user...');
  }

  function openReportModal() {
    const modal = document.getElementById('report-modal');
    if (modal) modal.classList.remove('hidden');
  }

  function closeReportModal() {
    const modal = document.getElementById('report-modal');
    if (modal) modal.classList.add('hidden');
    document.querySelectorAll('.modal-option').forEach((o) => o.classList.remove('selected'));
  }

  function sendChatMessage() {
    const input = document.getElementById('chat-input');
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    addMessage(text, 'mine');
    if (socket && currentRoomId) socket.emit('sendMessage', { roomId: currentRoomId, text });
    input.value = '';
    input.style.height = 'auto';
  }

  function bindEvents() {
    document.getElementById('ctrl-mic')?.addEventListener('click', toggleMute);
    document.getElementById('ctrl-cam')?.addEventListener('click', toggleCamera);
    document.getElementById('ctrl-switch-cam')?.addEventListener('click', switchCamera);
    document.getElementById('ctrl-chat')?.addEventListener('click', toggleChat);
    document.getElementById('ctrl-next')?.addEventListener('click', nextUser);
    document.getElementById('ctrl-end')?.addEventListener('click', endCall);
    document.getElementById('ctrl-report')?.addEventListener('click', openReportModal);

    document.getElementById('chat-close-btn')?.addEventListener('click', toggleChat);

    const sendBtn = document.getElementById('chat-send-btn');
    const chatInput = document.getElementById('chat-input');

    sendBtn?.addEventListener('click', sendChatMessage);

    chatInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendChatMessage();
      }
    });

    chatInput?.addEventListener('input', function () {
      this.style.height = 'auto';
      this.style.height = Math.min(this.scrollHeight, 100) + 'px';
    });

    document.getElementById('report-cancel-btn')?.addEventListener('click', closeReportModal);
    document.getElementById('report-submit-btn')?.addEventListener('click', () => {
      const selected = document.querySelector('.modal-option.selected');
      if (!selected) {
        Utils.showToast('Please select a reason');
        return;
      }
      closeReportModal();
      Utils.showToast('? User reported');
      nextUser();
    });

    document.getElementById('report-modal')?.addEventListener('click', function (e) {
      if (e.target === this) closeReportModal();
    });

    document.querySelectorAll('.modal-option').forEach((opt) => {
      opt.addEventListener('click', function () {
        document.querySelectorAll('.modal-option').forEach((o) => o.classList.remove('selected'));
        this.classList.add('selected');
      });
    });
  }

  return { init };
})();

VideoCallPage.init();
