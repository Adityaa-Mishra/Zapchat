// ===========================
// PROFILE PAGE
// ===========================

const ProfilePage = (() => {
  function init() {
    Router.register('page-profile', { onEnter, onLeave });
    bindEvents();
  }

  function onEnter() {
    renderProfile();
    renderInterests();
  }

  function onLeave() {}

  function renderProfile() {
    const p = State.profile;
    const fields = {
      'profile-avatar': p.avatar,
      'profile-username-display': p.username,
      'profile-joined-display': `Joined ${p.joined}`,
      'profile-total-calls': p.totalCalls,
      'profile-total-minutes': p.totalMinutes,
    };
    Object.entries(fields).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    });

    const usernameInput = document.getElementById('profile-username-input');
    if (usernameInput) usernameInput.value = p.username;

    const bioInput = document.getElementById('profile-bio-input');
    if (bioInput) bioInput.value = p.bio;

    const genderField = document.getElementById('profile-gender-display');
    const genderMap = { male: '♂️ Male', female: '♀️ Female', other: '⚧ Other' };
    if (genderField) genderField.textContent = genderMap[p.gender] || '♂️ Male';
  }

  function renderInterests() {
    const container = document.getElementById('interests-grid');
    if (!container) return;
    container.innerHTML = '';
    INTERESTS_LIST.forEach(interest => {
      const tag = document.createElement('div');
      tag.className = 'interest-tag' + (State.profile.interests.includes(interest) ? ' selected' : '');
      tag.textContent = interest;
      tag.addEventListener('click', function() {
        this.classList.toggle('selected');
        if (this.classList.contains('selected')) {
          if (!State.profile.interests.includes(interest)) State.profile.interests.push(interest);
        } else {
          State.profile.interests = State.profile.interests.filter(i => i !== interest);
        }
      });
      container.appendChild(tag);
    });
  }

  function bindEvents() {
    document.getElementById('profile-save-btn')?.addEventListener('click', () => {
      const username = document.getElementById('profile-username-input')?.value.trim();
      const bio = document.getElementById('profile-bio-input')?.value.trim();
      if (username) State.profile.username = username;
      if (bio) State.profile.bio = bio;
      renderProfile();
      Utils.showToast('✅ Profile saved!');
      const btn = document.getElementById('profile-save-btn');
      if (btn) {
        btn.textContent = '✅ Saved!';
        setTimeout(() => { btn.textContent = 'Save Changes'; }, 2000);
      }
    });

    document.getElementById('profile-back-btn')?.addEventListener('click', () => {
      Router.navigate('page-landing');
    });

    // Avatar emoji picker (simplified)
    document.getElementById('profile-avatar-edit')?.addEventListener('click', () => {
      const emojis = ['😎', '🤩', '😏', '🤔', '😄', '🥳', '😴', '🤗', '🦊', '🐼', '🦁', '🐯'];
      State.profile.avatar = emojis[Math.floor(Math.random() * emojis.length)];
      const el = document.getElementById('profile-avatar');
      if (el) {
        el.textContent = State.profile.avatar;
        el.style.animation = 'none';
        requestAnimationFrame(() => { el.style.animation = 'pop 0.3s ease'; });
      }
    });
  }

  return { init };
})();

// ===========================
// HISTORY PAGE
// ===========================

const HistoryPage = (() => {
  function init() {
    Router.register('page-history', { onEnter, onLeave });
    bindEvents();
  }

  function onEnter() {
    renderHistory();
  }

  function onLeave() {}

  function renderHistory() {
    const container = document.getElementById('history-list');
    if (!container) return;

    if (State.callHistory.length === 0) {
      container.innerHTML = `
        <div class="history-empty animate-fade-in">
          <span class="history-empty-icon">📞</span>
          <h3>No calls yet!</h3>
          <p>Start chatting to see your history here</p>
        </div>
      `;
      return;
    }

    container.innerHTML = '';
    State.callHistory.forEach((entry, i) => {
      const card = document.createElement('div');
      card.className = 'history-card animate-slide-up';
      card.style.animationDelay = `${i * 0.05}s`;
      card.innerHTML = `
        <div class="history-avatar">${entry.avatar}</div>
        <div class="history-info">
          <div class="history-name">${entry.name}</div>
          <div class="history-meta">
            <div class="history-meta-item">📅 ${Utils.formatDate(entry.timestamp)}</div>
          </div>
        </div>
        <div class="history-duration">⏱️ ${Utils.formatTime(entry.duration)}</div>
      `;
      container.appendChild(card);
    });
  }

  function bindEvents() {
    document.getElementById('history-back-btn')?.addEventListener('click', () => {
      Router.navigate('page-landing');
    });

    document.getElementById('history-clear-btn')?.addEventListener('click', () => {
      State.callHistory = [];
      renderHistory();
      Utils.showToast('🗑️ History cleared');
    });
  }

  return { init };
})();

ProfilePage.init();
HistoryPage.init();
