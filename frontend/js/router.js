// ===========================
// ZAP CHAT - ROUTER & UTILS
// ===========================

const Router = (() => {
  let currentPage = null;
  const pages = {};

  function register(id, { onEnter, onLeave } = {}) {
    pages[id] = { onEnter, onLeave };
  }

  function navigate(id) {
    if (currentPage) {
      const el = document.getElementById(currentPage);
      if (el) el.classList.remove('active');
      if (pages[currentPage]?.onLeave) pages[currentPage].onLeave();
    }
    currentPage = id;
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
    if (pages[id]?.onEnter) pages[id].onEnter();
    window.scrollTo(0, 0);
  }

  function current() { return currentPage; }

  return { register, navigate, current };
})();

// ===========================
// UTILS
// ===========================

const Utils = {
  $(sel) { return document.querySelector(sel); },
  $$(sel) { return [...document.querySelectorAll(sel)]; },

  formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  },

  formatDate(date) {
    return new Intl.DateTimeFormat('en', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    }).format(date);
  },

  randomItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  },

  sleep(ms) { return new Promise(r => setTimeout(r, ms)); },

  showToast(msg, duration = 2500) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(20px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  makeDraggable(el) {
    let startX, startY, startLeft, startTop, isDragging = false;

    const onPointerDown = (e) => {
      isDragging = true;
      const rect = el.getBoundingClientRect();
      startLeft = rect.left;
      startTop = rect.top;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      startX = clientX;
      startY = clientY;
      el.style.cursor = 'grabbing';
      el.style.transition = 'none';
      e.preventDefault();
    };

    const onPointerMove = (e) => {
      if (!isDragging) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const dx = clientX - startX;
      const dy = clientY - startY;
      const newLeft = Math.max(0, Math.min(window.innerWidth - el.offsetWidth, startLeft + dx));
      const newTop = Math.max(0, Math.min(window.innerHeight - el.offsetHeight, startTop + dy));
      el.style.left = newLeft + 'px';
      el.style.top = newTop + 'px';
      el.style.right = 'auto';
    };

    const onPointerUp = () => {
      isDragging = false;
      el.style.cursor = 'grab';
      el.style.transition = '';
    };

    el.addEventListener('mousedown', onPointerDown);
    el.addEventListener('touchstart', onPointerDown, { passive: false });
    document.addEventListener('mousemove', onPointerMove);
    document.addEventListener('touchmove', onPointerMove, { passive: false });
    document.addEventListener('mouseup', onPointerUp);
    document.addEventListener('touchend', onPointerUp);
  }
};

// ===========================
// STATE
// ===========================

const State = {
  gender: null,
  lookingFor: null,
  callTimer: 0,
  callTimerInterval: null,
  isMuted: false,
  isCameraOff: false,
  isChatOpen: false,
  currentRoomId: null,
  currentPeer: null,
  callHistory: [],
  profile: {
    username: 'CoolUser' + Math.floor(Math.random() * 9999),
    bio: 'Hey there! Ready to meet new people 👋',
    interests: ['Music', 'Gaming', 'Travel'],
    gender: 'male',
    avatar: '😎',
    joined: 'May 2025',
    totalCalls: 47,
    totalMinutes: 183
  },

  addToHistory(entry) {
    this.callHistory.unshift({ ...entry, id: Date.now() });
    if (this.callHistory.length > 50) this.callHistory.pop();
  }
};

// Mock data
const MOCK_NAMES = [
  'Alex K.', 'Sam R.', 'Jordan M.', 'Casey L.', 'Riley P.',
  'Taylor N.', 'Drew S.', 'Quinn B.', 'Avery T.', 'Morgan W.'
];
const MOCK_AVATARS = ['🧑', '👩', '🧔', '👱', '👩‍🦱', '👨‍🦯', '🧑‍🎤', '👩‍💻', '🧑‍🎨'];
const SEARCH_MESSAGES = [
  'Scanning the globe for someone cool... 🌍',
  'Finding your perfect match... ✨',
  'Almost there, searching... 🔍',
  'Connecting you with someone awesome... 🚀',
  'Looking for your vibe... 🎵',
  'The universe is finding someone for you... 🌙',
  'Zapping through users... ⚡',
];
const INTERESTS_LIST = [
  'Music', 'Gaming', 'Travel', 'Fitness', 'Art', 'Tech',
  'Food', 'Movies', 'Books', 'Photography', 'Fashion', 'Sports',
  'Cooking', 'Dance', 'Comedy', 'Animals'
];
const MOCK_MESSAGES = [
  'Hey! How are you?', 'Where are you from?', 'What do you do?',
  'Cool setup! 😎', 'Nice to meet you!', 'You seem fun!',
  'What music do you like?', '👋 hello!', 'lol same!', 'that\'s awesome!'
];

window.Router = Router;
window.Utils = Utils;
window.State = State;
window.MOCK_NAMES = MOCK_NAMES;
window.MOCK_AVATARS = MOCK_AVATARS;
window.SEARCH_MESSAGES = SEARCH_MESSAGES;
window.INTERESTS_LIST = INTERESTS_LIST;
window.MOCK_MESSAGES = MOCK_MESSAGES;
