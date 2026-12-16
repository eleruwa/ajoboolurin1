document.addEventListener('DOMContentLoaded', () => {
  // Provide a local favicon for browsers that request /favicon.ico automatically.
  if (!document.querySelector('link[rel~="icon"]')) {
    const favicon = document.createElement('link');
    favicon.rel = 'icon';
    favicon.type = 'image/svg+xml';
    favicon.href = 'assets/svg/eleruwa-crest.svg';
    document.head.appendChild(favicon);
  }

  // Keyboard accessibility: expose a skip link and a stable main landmark.
  const main = document.querySelector('main');
  if (main) {
    main.id = main.id || 'main-content';
    const skipLink = document.createElement('a');
    skipLink.className = 'skip-link';
    skipLink.href = '#main-content';
    skipLink.textContent = 'Skip to main content';
    document.body.prepend(skipLink);
  }

  // 1. Dynamic Footer Year
  const yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // 2. Mobile Navigation Toggle
  const navToggle = document.getElementById('navToggle');
  const siteNav = document.getElementById('siteNav');
  if (navToggle && siteNav) {
    navToggle.addEventListener('click', () => {
      const isOpen = siteNav.classList.toggle('open');
      navToggle.classList.toggle('active', isOpen);
      navToggle.setAttribute('aria-expanded', String(isOpen));
      document.body.classList.toggle('nav-open', isOpen);
    });

    siteNav.addEventListener('click', (event) => {
      if (event.target.closest('a') && siteNav.classList.contains('open')) {
        siteNav.classList.remove('open');
        navToggle.classList.remove('active');
        navToggle.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('nav-open');
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && siteNav.classList.contains('open')) {
        siteNav.classList.remove('open');
        navToggle.classList.remove('active');
        navToggle.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('nav-open');
        navToggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 960 && siteNav.classList.contains('open')) {
        siteNav.classList.remove('open');
        navToggle.classList.remove('active');
        navToggle.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('nav-open');
      }
    });
  }

  // 3. Sticky Header Shadow on Scroll
  const siteHeader = document.getElementById('siteHeader');
  if (siteHeader) {
    window.addEventListener('scroll', () => {
      siteHeader.classList.toggle('scrolled', window.scrollY > 24);
    }, { passive: true });
  }

  // 4. Palace Secretariat Audience Form AJAX Handler
  const contactForm = document.getElementById('palaceContactForm');
  const feedbackEl = document.getElementById('formFeedback');
  const submitBtn = document.getElementById('submitBtn');

  if (contactForm && feedbackEl && submitBtn) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }

      const originalBtnText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Transmitting to Palace Registry...';
      feedbackEl.style.display = 'none';

      try {
        const formData = new URLSearchParams(new FormData(contactForm));
        const response = await fetch(contactForm.action, {
          method: 'POST',
          body: formData
        });

        const result = await response.json().catch(() => ({}));

        feedbackEl.style.display = 'block';
        if (response.ok && result.status === 'success') {
          feedbackEl.style.backgroundColor = '#ecfdf5';
          feedbackEl.style.color = '#065f46';
          feedbackEl.style.border = '1px solid #a7f3d0';
          feedbackEl.textContent = result.message;
          contactForm.reset();
        } else {
          feedbackEl.style.backgroundColor = '#fef2f2';
          feedbackEl.style.color = '#991b1b';
          feedbackEl.style.border = '1px solid #fecaca';
          feedbackEl.textContent = result.message || 'Unable to submit request. Please try again.';
        }
      } catch (err) {
        feedbackEl.style.display = 'block';
        feedbackEl.style.backgroundColor = '#fef2f2';
        feedbackEl.style.color = '#991b1b';
        feedbackEl.style.border = '1px solid #fecaca';
        feedbackEl.textContent = 'Unable to contact the Palace registry. Please try again or email secretariat@eleruwa.com.ng directly.';
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    });
  }
});
