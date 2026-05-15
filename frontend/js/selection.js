// ===========================
// GENDER SELECTION PAGE
// ===========================

const GenderPage = (() => {

  function init() {
    Router.register('page-gender', { onEnter, onLeave });
    bindEvents();
  }

  function onEnter() {
    resetSelections();
    animateIn();
  }

  function onLeave() {}

  function animateIn() {
    const cards = document.querySelectorAll('#page-gender .gender-card');
    cards.forEach((card, i) => {
      card.style.opacity = '0';
      card.style.transform = 'translateY(20px)';
      setTimeout(() => {
        card.style.transition = 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
        card.style.opacity = '1';
        card.style.transform = 'translateY(0)';
      }, i * 60);
    });
  }

  function resetSelections() {
    document.querySelectorAll('#page-gender .gender-card').forEach(c => c.classList.remove('selected'));
    State.gender = null;
    State.lookingFor = null;
    updateContinueBtn();
  }

  function bindEvents() {
    // Gender cards
    document.querySelectorAll('#gender-select .gender-card').forEach(card => {
      card.addEventListener('click', function() {
        document.querySelectorAll('#gender-select .gender-card').forEach(c => c.classList.remove('selected'));
        this.classList.add('selected');
        State.gender = this.dataset.value;
        // Bounce animation
        this.style.animation = 'none';
        requestAnimationFrame(() => {
          this.style.animation = 'pop 0.3s ease';
        });
        updateContinueBtn();
      });
    });

    // Looking for cards
    document.querySelectorAll('#looking-select .gender-card').forEach(card => {
      card.addEventListener('click', function() {
        document.querySelectorAll('#looking-select .gender-card').forEach(c => c.classList.remove('selected'));
        this.classList.add('selected');
        State.lookingFor = this.dataset.value;
        this.style.animation = 'none';
        requestAnimationFrame(() => {
          this.style.animation = 'pop 0.3s ease';
        });
        updateContinueBtn();
      });
    });

    // Continue button
    const continueBtn = document.getElementById('gender-continue-btn');
    if (continueBtn) {
      continueBtn.addEventListener('click', () => {
        if (!State.gender || !State.lookingFor) {
          Utils.showToast('Please make both selections!');
          shakeElement(continueBtn);
          return;
        }
        if (State.gender === 'other') {
          Utils.showToast('Please select Male or Female for matching');
          shakeElement(continueBtn);
          return;
        }
        Router.navigate('page-searching');
      });
    }

    // Back button
    const backBtn = document.getElementById('gender-back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', () => Router.navigate('page-landing'));
    }
  }

  function updateContinueBtn() {
    const btn = document.getElementById('gender-continue-btn');
    if (!btn) return;
    if (State.gender && State.lookingFor) {
      btn.classList.remove('btn-ghost');
      btn.classList.add('btn-primary');
      btn.style.opacity = '1';
    } else {
      btn.classList.remove('btn-primary');
      btn.classList.add('btn-ghost');
      btn.style.opacity = '0.5';
    }
  }

  function shakeElement(el) {
    el.style.animation = 'none';
    requestAnimationFrame(() => {
      el.style.animation = 'shake 0.4s ease';
    });
  }

  return { init };
})();

// ===========================
// SEARCHING PAGE
// ===========================

const SearchingPage = (() => {
  let messageInterval = null;
  let queueStatusListener = null;
  let matchFoundListener = null;
  let peopleCount = 0;
  let messageIndex = 0;

  function init() {
    Router.register('page-searching', { onEnter, onLeave });
    bindEvents();
  }

  function onEnter() {
    startSearch();
  }

  function onLeave() {
    stopSearch();
  }

  function startSearch() {
    peopleCount = Math.floor(Math.random() * 5000) + 1000;
    const countEl = document.getElementById('search-people-count');
    if (countEl) countEl.textContent = peopleCount.toLocaleString();

    // Cycle messages
    messageIndex = 0;
    updateMessage();
    messageInterval = setInterval(() => {
      messageIndex = (messageIndex + 1) % SEARCH_MESSAGES.length;
      updateMessage();
      // Update random count
      peopleCount += Math.floor(Math.random() * 20) - 10;
      if (countEl) countEl.textContent = Math.max(500, peopleCount).toLocaleString();
    }, 2000);

    const socket = SocketClient.ensureSocket();
    if (!socket) {
      Utils.showToast('Server connection unavailable');
      Router.navigate('page-gender');
      return;
    }

    queueStatusListener = ({ message }) => {
      if (message) {
        const el = document.getElementById('searching-message');
        if (el) el.textContent = message;
      }
    };

    matchFoundListener = ({ roomId, peer }) => {
      State.currentRoomId = roomId;
      State.currentPeer = peer;
      Router.navigate('page-videocall');
    };

    socket.on('queueStatus', queueStatusListener);
    socket.on('matchFound', matchFoundListener);
    socket.emit('joinQueue', {
      gender: SocketClient.normalizeGender(State.gender),
      preferredGender: SocketClient.normalizeGender(State.lookingFor)
    });
  }

  function stopSearch() {
    if (messageInterval) { clearInterval(messageInterval); messageInterval = null; }
    const socket = SocketClient.getSocket();
    if (socket && queueStatusListener) socket.off('queueStatus', queueStatusListener);
    if (socket && matchFoundListener) socket.off('matchFound', matchFoundListener);
    if (!State.currentRoomId) SocketClient.disconnect();
    queueStatusListener = null;
    matchFoundListener = null;
  }

  function updateMessage() {
    const el = document.getElementById('searching-message');
    if (!el) return;
    el.style.opacity = '0';
    setTimeout(() => {
      el.textContent = SEARCH_MESSAGES[messageIndex];
      el.style.opacity = '1';
      el.style.transition = 'opacity 0.4s ease';
    }, 200);
  }

  function bindEvents() {
    const cancelBtn = document.getElementById('search-cancel-btn');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        Router.navigate('page-landing');
      });
    }
  }

  return { init };
})();

GenderPage.init();
SearchingPage.init();
