const SocketClient = (() => {
  let socket = null;
  let listenersBound = false;

  const resolveSocketUrl = () => {
    if (window.APP_SOCKET_URL) return window.APP_SOCKET_URL;

    const { protocol, hostname, port } = window.location;
    if (protocol === 'file:') return 'http://localhost:5000';
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      if (port === '5000') return `${protocol}//${hostname}:5000`;
      return `${protocol}//${hostname}:5000`;
    }
    return window.location.origin;
  };

  const normalizeGender = (value) => {
    if (value === 'boys') return 'male';
    if (value === 'girls') return 'female';
    if (value === 'both') return 'both';
    return value;
  };

  function connect() {
    if (socket && socket.connected) return socket;
    if (!window.io) return null;

    const gender = normalizeGender(State.gender);
    const preferredGender = normalizeGender(State.lookingFor);
    const token = window.APP_AUTH_TOKEN || localStorage.getItem('zapChatAuthToken');
    const authPayload = {
      gender,
      preferredGender,
      ...(token ? { token } : { guest: true })
    };

    socket = window.io(resolveSocketUrl(), {
      auth: authPayload,
      transports: ['websocket', 'polling']
    });

    bindCommonListeners();
    return socket;
  }

  function bindCommonListeners() {
    if (!socket || listenersBound) return;
    listenersBound = true;

    socket.on('connect_error', () => {
      Utils.showToast('Unable to connect to backend on localhost:5000');
      if (Router.current() === 'page-searching') Router.navigate('page-gender');
    });

    socket.on('queueError', ({ message }) => {
      Utils.showToast(message || 'Queue error');
      if (Router.current() === 'page-searching') Router.navigate('page-gender');
    });

    socket.on('noUsersOnline', ({ message }) => {
      const fallback = 'No users currently to match with. Please try again.';
      Utils.showToast(message || fallback, 4000);
      if (Router.current() === 'page-searching') Router.navigate('page-gender');
    });
  }

  function ensureSocket() {
    return connect();
  }

  function disconnect() {
    if (!socket) return;
    socket.disconnect();
    socket = null;
    listenersBound = false;
  }

  function getSocket() {
    return socket;
  }

  return { ensureSocket, disconnect, getSocket, normalizeGender };
})();

window.SocketClient = SocketClient;
