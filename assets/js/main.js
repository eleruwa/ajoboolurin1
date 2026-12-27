document.addEventListener('DOMContentLoaded', () => {
  if (!document.querySelector('link[rel~="icon"]')) {
    const favicon = document.createElement('link');
    favicon.rel = 'icon';
    favicon.type = 'image/jpeg';
    favicon.href = 'eleruwapalaceemblem.jpg';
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

  const publicationList = document.getElementById('publicationList');
  const publicationError = document.getElementById('publicationError');
  if (publicationList && publicationError) {
    const safeHttpUrl = (value) => {
      if (typeof value !== 'string' || value.startsWith('//')) return '';
      try {
        const url = new URL(value, window.location.origin);
        return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
      } catch {
        return '';
      }
    };

    fetch('content/publications.json')
      .then((response) => {
        if (!response.ok) throw new Error(`Request failed: ${response.status}`);
        return response.json();
      })
      .then((data) => {
        if (!data || !Array.isArray(data.items)) {
          throw new Error('Publication data has an invalid format.');
        }

        publicationList.replaceChildren();
        data.items.forEach((item) => {
          if (!item || typeof item.title !== 'string' || typeof item.summary !== 'string') return;

          const article = document.createElement('article');
          article.className = 'card';

          const type = document.createElement('span');
          type.className = 'badge';
          type.textContent = [item.type, item.category].filter(Boolean).join(' · ');
          article.append(type);

          const title = document.createElement('h3');
          title.textContent = item.title;
          article.append(title);

          if (item.publishedAt) {
            const date = document.createElement('p');
            date.className = 'meta-text';
            date.textContent = item.publishedAt;
            article.append(date);
          }

          const summary = document.createElement('p');
          summary.textContent = item.summary;
          article.append(summary);

          const imageUrl = safeHttpUrl(item.image);
          if (imageUrl && new URL(imageUrl).origin === window.location.origin) {
            const image = document.createElement('img');
            image.className = 'publication-image';
            image.src = imageUrl;
            image.alt = item.title;
            image.loading = 'lazy';
            article.prepend(image);
          }

          if (typeof item.body === 'string' && item.body.trim()) {
            const details = document.createElement('details');
            const summaryLabel = document.createElement('summary');
            summaryLabel.textContent = 'Read full publication';
            details.append(summaryLabel);
            item.body.split(/\n\s*\n/).forEach((paragraph) => {
              if (!paragraph.trim()) return;
              const bodyParagraph = document.createElement('p');
              bodyParagraph.textContent = paragraph.trim();
              details.append(bodyParagraph);
            });
            article.append(details);
          }

          const link = safeHttpUrl(item.link);
          const attachment = safeHttpUrl(item.attachment);
          [
            link && { href: link, label: item.linkLabel || 'Read more →' },
            attachment && { href: attachment, label: 'Download attachment →' }
          ].filter(Boolean).forEach((publicationLink) => {
            const anchor = document.createElement('a');
            anchor.className = 'text-link';
            anchor.href = publicationLink.href;
            anchor.textContent = publicationLink.label;
            if (new URL(publicationLink.href).origin !== window.location.origin) {
              anchor.target = '_blank';
              anchor.rel = 'noopener noreferrer';
            }
            article.append(anchor);
          });

          publicationList.append(article);
        });

        if (!publicationList.children.length) {
          publicationList.textContent = 'There are no publications to display yet.';
        }
      })
      .catch((error) => {
        console.error('Unable to load palace publications:', error);
        publicationList.replaceChildren();
        publicationError.hidden = false;
        publicationError.textContent = 'Palace publications could not be loaded. Please try again later.';
      });
  }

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
