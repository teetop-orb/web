(() => {
  'use strict';

  document.documentElement.classList.add('js');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Optional hosted images. Empty URL values keep the packaged fallbacks/artwork.
  const imageMap = window.TEETOP_IMAGE_URLS || {};
  const validImageUrl = (raw) => {
    if (typeof raw !== 'string' || !raw.trim()) return false;
    try {
      const parsed = new URL(raw.trim(), window.location.href);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (_) { return false; }
  };
  document.querySelectorAll('img[data-image-key]').forEach((img) => {
    const key = img.dataset.imageKey;
    const remoteUrl = imageMap[key];
    if (!validImageUrl(remoteUrl)) return;
    img.addEventListener('load', () => {
      img.classList.add('image-loaded');
      const shell = img.closest('.image-shell');
      if (shell) shell.classList.add('has-image');
    }, { once: true });
    img.addEventListener('error', () => {
      img.classList.remove('image-loaded');
      const shell = img.closest('.image-shell');
      if (shell) shell.classList.remove('has-image');
      const fallback = img.dataset.fallbackSrc;
      if (fallback && img.getAttribute('src') !== fallback) img.src = fallback;
    }, { once: true });
    img.src = remoteUrl.trim();
  });

  const navToggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.main-nav');

  // Mobile navigation: accessible, keyboard-friendly, and closes after selection.
  if (navToggle && nav) {
    navToggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
      navToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
    });
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', 'Open navigation');
      });
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.focus();
      }
    });
  }

  // Reveal sections as they enter the viewport. Content stays visible without JS.
  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reducedMotion) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  // Pause moving ribbons when a keyboard user focuses a link or control inside them.
  document.querySelectorAll('.ticker, .skills-marquee, .project-marquee, .outcome-marquee').forEach((rail) => {
    rail.addEventListener('focusin', () => { const track = rail.querySelector('[data-marquee]'); if (track) track.style.animationPlayState = 'paused'; });
    rail.addEventListener('focusout', () => { const track = rail.querySelector('[data-marquee]'); if (track) track.style.animationPlayState = ''; });
  });

  // Gentle 3D card tilt on pointer devices only. No tilt on touch screens.
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (canHover && !reducedMotion) {
    document.querySelectorAll('[data-tilt]').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        const rotateY = (x - 0.5) * 5;
        const rotateX = (0.5 - y) * 5;
        card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-2px)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }

  // Only one FAQ answer is open at a time to keep the page tidy.
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach((item) => {
    item.addEventListener('toggle', () => {
      if (item.open) faqItems.forEach((other) => { if (other !== item) other.open = false; });
    });
  });

  // Demo enquiry handler. Add the academy's confirmed WhatsApp number below
  // before enabling live sending; no number is guessed or invented here.
  const SITE_CONFIG = {
    whatsappNumber: '' // Example format: 2348012345678 (digits only)
  };
  const form = document.getElementById('enquiry-form');
  const status = document.getElementById('form-status');
  if (form && status) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const values = new FormData(form);
      const message = [
        'Hello Teetop Orb Tech Academy, I would like to ask about a programme.',
        `Name: ${String(values.get('name') || '').trim()}`,
        `Phone: ${String(values.get('phone') || '').trim()}`,
        `Interested in: ${String(values.get('interest') || '').trim()}`,
        `Question: ${String(values.get('message') || '').trim() || 'Please share the current programme details.'}`
      ].join('\n');

      if (/^\d{10,15}$/.test(SITE_CONFIG.whatsappNumber)) {
        const url = `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
        window.open(url, '_blank', 'noopener,noreferrer');
        status.textContent = 'Your enquiry has been prepared in WhatsApp. Please review it and send it to the academy.';
      } else {
        status.textContent = 'The enquiry form is ready, but the academy’s official WhatsApp number has not been added yet. Add it in script.js before publishing this form.';
      }
    });
  }

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
