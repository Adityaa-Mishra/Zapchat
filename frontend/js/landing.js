// ===========================
// LANDING PAGE
// ===========================

const LandingPage = (() => {

  function init() {
    Router.register('page-landing', { onEnter, onLeave });
    bindEvents();
  }

  function onEnter() {
    startCounterAnimations();
  }

  function onLeave() {}

  function bindEvents() {
    // Start chatting button
    const startBtn = document.getElementById('hero-start-btn');
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        Router.navigate('page-gender');
      });
    }

    const startBtn2 = document.getElementById('cta-start-btn');
    if (startBtn2) {
      startBtn2.addEventListener('click', () => {
        Router.navigate('page-gender');
      });
    }

    // Navbar links
    document.querySelectorAll('[data-nav]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const target = el.dataset.nav;
        Router.navigate(target);
      });
    });

    // Mobile menu
    const menuToggle = document.getElementById('menu-toggle');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileBackdrop = document.getElementById('mobile-menu-backdrop');
    if (menuToggle && mobileMenu) {
      const closeMenu = () => {
        mobileMenu.classList.remove('open');
        mobileBackdrop?.classList.remove('open');
      };

      menuToggle.addEventListener('click', () => {
        const willOpen = !mobileMenu.classList.contains('open');
        mobileMenu.classList.toggle('open', willOpen);
        mobileBackdrop?.classList.toggle('open', willOpen);
      });

      mobileBackdrop?.addEventListener('click', closeMenu);
      mobileMenu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', closeMenu);
      });
    }

    // Button bounce on hover
    document.querySelectorAll('.btn').forEach(btn => {
      btn.addEventListener('mouseenter', function() {
        this.style.animation = 'none';
      });
    });
  }

  function startCounterAnimations() {
    const counters = document.querySelectorAll('[data-counter]');
    counters.forEach(el => {
      const target = parseInt(el.dataset.counter);
      const suffix = el.dataset.suffix || '';
      let current = 0;
      const step = target / 60;
      const timer = setInterval(() => {
        current = Math.min(current + step, target);
        el.textContent = Math.floor(current).toLocaleString() + suffix;
        if (current >= target) clearInterval(timer);
      }, 16);
    });
  }

  return { init };
})();

LandingPage.init();
