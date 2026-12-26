document.addEventListener('DOMContentLoaded', () => {
  if (!document.querySelector('link[rel~="icon"]')) {
    const favicon = document.createElement('link');
    favicon.rel = 'icon';
    favicon.type = 'image/svg+xml';
    favicon.href = 'assets/svg/eleruwa-crest.svg';
    document.head.appendChild(favicon);
  }

  const main = document.querySelector('main');
  if (main) {
    main.id = main.id || 'main-content';
    const skipLink = document.createElement('a');
    skipLink.className = 'skip-link';
    skipLink.href = '#main-content';
    skipLink.textContent = 'Skip to main content';
    document.body.prepend(skipLink);
  }

  const yearEl = document.getElementById('currentYear');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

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

  const siteHeader = document.getElementById('siteHeader');
  if (siteHeader) {
    window.addEventListener('scroll', () => {
      siteHeader.classList.toggle('scrolled', window.scrollY > 24);
    }, { passive: true });
  }

  const contactForm = document.getElementById('palaceContactForm');
  const feedbackEl = document.getElementById('formFeedback');

  if (contactForm && feedbackEl) {
    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();

      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }

      const data = new FormData(contactForm);
      const fullName = String(data.get('fullName') || '').trim();
      const email = String(data.get('email') || '').trim();
      const phone = String(data.get('phone') || '').trim();
      const inquiryType = String(data.get('inquiryType') || '').trim();
      const organization = String(data.get('organization') || '').trim() || 'Not specified';
      const message = String(data.get('message') || '').trim();
      const subject = `[Palace Inquiry] ${inquiryType} — ${fullName}`;
      const body = [
        'PALACE OF THE ELERUWA OF ERUWALAND',
        '',
        `Full Name & Title: ${fullName}`,
        `Email Address: ${email}`,
        `Telephone/WhatsApp: ${phone}`,
        `Compound, Quarter, or Organization: ${organization}`,
        `Subject / Purpose: ${inquiryType}`,
        '',
        'Message / Summary of Request:',
        message
      ].join('\n');

      window.location.href = `mailto:secretariat@eleruwa.com.ng?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      feedbackEl.style.display = 'block';
      feedbackEl.style.backgroundColor = '#eff6ff';
      feedbackEl.style.color = '#1e3a8a';
      feedbackEl.style.border = '1px solid #bfdbfe';
      feedbackEl.textContent = 'Your email application should open with this request prepared. Review it and press Send to contact the Palace Secretariat.';
    });
  }
});
