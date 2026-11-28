document.addEventListener('DOMContentLoaded', () => {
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
        const formData = new FormData(contactForm);
        const response = await fetch(contactForm.action, {
          method: 'POST',
          body: formData
        });

        const result = await response.json();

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
        feedbackEl.textContent = 'Network error while contacting the Palace server. You may write directly to secretariat@eleruwa.com.ng.';
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    });
  }
});
