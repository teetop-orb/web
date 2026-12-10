(async () => {
  'use strict';

  // Load the shared site shell before wiring navigation, footer and page interactions.
  try {
    const [headerResponse, footerResponse] = await Promise.all([
      fetch(new URL('includes/header.html', document.baseURI), { cache: 'no-cache' }),
      fetch(new URL('includes/footer.html', document.baseURI), { cache: 'no-cache' })
    ]);
    if (!headerResponse.ok || !footerResponse.ok) {
      throw new Error('The shared header or footer could not be loaded.');
    }
    const [headerMarkup, footerMarkup] = await Promise.all([
      headerResponse.text(),
      footerResponse.text()
    ]);
    const headerSlot = document.querySelector('[data-site-header]');
    const footerSlot = document.querySelector('[data-site-footer]');
    if (headerSlot) headerSlot.replaceWith(document.createRange().createContextualFragment(headerMarkup));
    if (footerSlot) footerSlot.replaceWith(document.createRange().createContextualFragment(footerMarkup));

    // Use the official Teetop & Gen PNG as a real image, with no background treatment.
    const officialLogoUrl = new URL('assets/TEETOP%20%26%20GEN%20LOGO.png', document.baseURI).href;
    document.querySelectorAll('img.brand-image').forEach((image) => {
      image.src = officialLogoUrl;
      image.alt = 'Teetop & Gen logo';
      image.style.objectFit = 'contain';
      image.style.background = 'transparent';
    });
    document.querySelectorAll('link[rel~="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]').forEach((iconLink) => {
      iconLink.href = officialLogoUrl;
      iconLink.type = 'image/png';
    });

    // Load the newest shared styles even on pages with older stylesheet query strings.
    document.querySelectorAll('link[rel="stylesheet"][href]').forEach((stylesheet) => {
      try {
        const styleUrl = new URL(stylesheet.href);
        if (styleUrl.pathname.endsWith('/styles.css')) {
          styleUrl.searchParams.set('v', '20261210-review-form-feedback-v4');
          stylesheet.href = styleUrl.href;
        }
      } catch (_) { /* Keep external font and other stylesheets unchanged. */ }
    });

    // Remove visible platform labels; each link keeps its accessible aria-label and title.
    document.querySelectorAll('.social-link > span').forEach((label) => label.remove());

    // Apply the current-page state from one shared navigation definition.
    const currentPagePath = window.location.pathname.endsWith('/')
      ? window.location.pathname + 'index.html'
      : window.location.pathname;
    document.querySelectorAll('.site-header .main-nav a[href]').forEach((link) => {
      const destination = new URL(link.getAttribute('href'), window.location.href);
      if (destination.pathname === currentPagePath) {
        link.setAttribute('aria-current', 'page');
        const dropdown = link.closest('.nav-dropdown');
        const trigger = dropdown && dropdown.querySelector(':scope > summary');
        if (trigger) trigger.classList.add('is-current');
        const subDropdown = link.closest('.nav-subdropdown');
        const subTrigger = subDropdown && subDropdown.querySelector(':scope > summary');
        if (subTrigger) subTrigger.classList.add('is-current');
      }
    });
  } catch (error) {
    console.error('Teetop Orb shared site shell:', error);
  }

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
      const shell = img.closest('.image-shell') || img.closest('.portfolio-item');
      if (shell) shell.classList.add('has-image');
    }, { once: true });
    img.addEventListener('error', () => {
      img.classList.remove('image-loaded');
      const shell = img.closest('.image-shell') || img.closest('.portfolio-item');
      if (shell) shell.classList.remove('has-image');
      const fallback = img.dataset.fallbackSrc;
      if (fallback && img.getAttribute('src') !== fallback) img.src = fallback;
    }, { once: true });
    img.src = remoteUrl.trim();
  });

  const navToggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.main-nav');

  // Accessible multi-level dropdowns and compact responsive navigation.
  if (nav) {
    const dropdowns = Array.from(nav.querySelectorAll('.nav-dropdown'));
    const subDropdowns = Array.from(nav.querySelectorAll('.nav-subdropdown'));

    dropdowns.forEach((dropdown) => {
      dropdown.addEventListener('toggle', () => {
        if (dropdown.open) {
          dropdowns.forEach((other) => {
            if (other !== dropdown) {
              other.open = false;
              other.querySelectorAll('.nav-subdropdown').forEach((sub) => { sub.open = false; });
            }
          });
        } else {
          dropdown.querySelectorAll('.nav-subdropdown').forEach((sub) => { sub.open = false; });
        }
      });
    });

    subDropdowns.forEach((subDropdown) => {
      subDropdown.addEventListener('toggle', () => {
        if (!subDropdown.open) return;
        const siblingGroups = Array.from(subDropdown.parentElement.querySelectorAll(':scope > .nav-subdropdown'));
        siblingGroups.forEach((sibling) => {
          if (sibling !== subDropdown) sibling.open = false;
        });
      });
    });

    if (navToggle) {
      navToggle.addEventListener('click', () => {
        const isOpen = nav.classList.toggle('is-open');
        navToggle.setAttribute('aria-expanded', String(isOpen));
        navToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
        if (!isOpen) {
          subDropdowns.forEach((sub) => { sub.open = false; });
          dropdowns.forEach((dropdown) => { dropdown.open = false; });
        }
      });
    }

    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('is-open');
        if (navToggle) {
          navToggle.setAttribute('aria-expanded', 'false');
          navToggle.setAttribute('aria-label', 'Open navigation');
        }
        subDropdowns.forEach((sub) => { sub.open = false; });
        dropdowns.forEach((dropdown) => { dropdown.open = false; });
      });
    });

    document.addEventListener('click', (event) => {
      if (!nav.contains(event.target)) {
        subDropdowns.forEach((sub) => { sub.open = false; });
        dropdowns.forEach((dropdown) => { dropdown.open = false; });
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;

      if (nav.classList.contains('is-open')) {
        subDropdowns.forEach((sub) => { sub.open = false; });
        dropdowns.forEach((dropdown) => { dropdown.open = false; });
        nav.classList.remove('is-open');
        if (navToggle) {
          navToggle.setAttribute('aria-expanded', 'false');
          navToggle.setAttribute('aria-label', 'Open navigation');
          navToggle.focus();
        }
        return;
      }

      const activeSubDropdown = subDropdowns.find((sub) => sub.open);
      if (activeSubDropdown) {
        activeSubDropdown.open = false;
        const trigger = activeSubDropdown.querySelector(':scope > summary');
        if (trigger) trigger.focus();
        return;
      }

      const activeDropdown = dropdowns.find((dropdown) => dropdown.open);
      if (activeDropdown) {
        activeDropdown.open = false;
        const trigger = activeDropdown.querySelector(':scope > summary');
        if (trigger) trigger.focus();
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
        'Hello Teetop Orb Academy, I would like to ask about a programme.',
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


  // Render the leadership team from the editable team-profiles.js configuration.
  const teamData = window.TEETOP_TEAM_PROFILES || {};
  const safeTeamImage = (value) => {
    if (typeof value !== 'string' || !value.trim()) return '';
    try {
      const url = new URL(value.trim(), window.location.href);
      return (url.protocol === 'https:' || url.protocol === 'http:') ? url.href : '';
    } catch (_) { return ''; }
  };
  const teamSocialIcons = {
    facebook: '<path fill="currentColor" d="M13.4 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.4-.1-2.6-.1-2.6 0-4.3 1.6-4.3 4.5V10H7v3h2.8v8h3.6Z"/>',
    x: '<path fill="currentColor" d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-7.4L5.5 22H2.4l7.3-8.4L1.8 2h6.5l4.4 6.8L18.9 2Zm-1.1 18h1.7L7.3 3.9H5.5L17.8 20Z"/>',
    linkedin: '<path fill="currentColor" d="M5.2 3.3a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2ZM3.4 9h3.6v11.6H3.4V9Zm5.8 0h3.4v1.6h.05c.48-.9 1.65-1.9 3.4-1.9 3.64 0 4.32 2.4 4.32 5.5v6.4h-3.55v-5.68c0-1.36-.02-3.1-1.9-3.1-1.91 0-2.2 1.48-2.2 3v5.78H9.2V9Z"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2.1"/><circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" stroke-width="2.1"/><circle cx="17.7" cy="6.5" r="1.25" fill="currentColor"/>',
    tiktok: '<path fill="currentColor" d="M14.2 2h3.1c.16 1.55 1.03 2.94 2.42 3.72.75.43 1.55.65 2.28.68v3.13a9.1 9.1 0 0 1-4.7-1.4v7.15a6.15 6.15 0 1 1-6.15-6.15c.43 0 .86.04 1.27.13v3.25a3.06 3.06 0 1 0 1.77 2.77V2Z"/>'
  };
  const renderTeamSocialLinks = (member) => {
    if (!Array.isArray(member.socialLinks) || !member.socialLinks.length) return null;
    const row = document.createElement('div');
    row.className = 'leader-social-links';
    member.socialLinks.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const platform = typeof item.platform === 'string' ? item.platform.toLowerCase() : '';
      const iconMarkup = teamSocialIcons[platform];
      if (!iconMarkup || typeof item.url !== 'string') return;
      let url;
      try {
        url = new URL(item.url.trim());
        if (url.protocol !== 'https:') return;
      } catch (_) { return; }
      const label = typeof item.label === 'string' && item.label.trim() ? item.label.trim() : platform.toUpperCase();
      const link = document.createElement('a');
      link.className = 'social-link social-link-' + platform;
      link.href = url.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', (member.name || 'Team member') + ' on ' + label);
      link.title = (member.name || 'Team member') + ' on ' + label;
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      icon.setAttribute('class', 'social-mark');
      icon.setAttribute('viewBox', '0 0 24 24');
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = iconMarkup;
      link.appendChild(icon);
      row.appendChild(link);
    });
    return row.children.length ? row : null;
  };

  const renderLeaderCards = (targetId, members, groupLabel) => {
    const target = document.getElementById(targetId);
    if (!target) return;
    const list = Array.isArray(members) ? members : [];
    list.forEach((member, index) => {
      if (!member || typeof member !== 'object') return;
      const card = document.createElement('article');
      card.className = 'leader-card';
      const imagePanel = document.createElement('div');
      imagePanel.className = 'leader-card-portrait';
      const imageUrl = safeTeamImage(member.imageUrl);
      if (imageUrl) {
        const img = document.createElement('img');
        img.src = imageUrl;
        img.alt = member.name ? 'Portrait of ' + member.name : groupLabel + ' portrait';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.addEventListener('error', () => {
          img.remove();
          imagePanel.classList.add('is-empty');
        }, { once: true });
        imagePanel.appendChild(img);
      } else {
        imagePanel.classList.add('is-empty');
      }
      if (!imageUrl) {
        const placeholder = document.createElement('div');
        placeholder.className = 'leader-photo-placeholder';
        const mark = document.createElement('span');
        mark.textContent = String(index + 1).padStart(2, '0');
        const note = document.createElement('small');
        note.textContent = 'Portrait to be added';
        placeholder.append(mark, note);
        imagePanel.appendChild(placeholder);
      }
      const content = document.createElement('div');
      content.className = 'leader-card-content';
      const kicker = document.createElement('span');
      kicker.className = 'leader-card-kicker';
      kicker.textContent = groupLabel;
      const name = document.createElement('h3');
      name.textContent = (typeof member.name === 'string' && member.name.trim()) ? member.name.trim() : 'Profile coming soon';
      const position = document.createElement('p');
      position.className = 'leader-card-position';
      position.textContent = (typeof member.position === 'string' && member.position.trim()) ? member.position.trim() : groupLabel;
      content.append(kicker, name, position);
      if (typeof member.bio === 'string' && member.bio.trim()) {
        const bio = document.createElement('p');
        bio.className = 'leader-card-bio';
        bio.textContent = member.bio.trim();
        content.appendChild(bio);
      } else {
        const bio = document.createElement('p');
        bio.className = 'leader-card-bio';
        bio.textContent = 'An approved profile introduction will be added here.';
        content.appendChild(bio);
        card.classList.add('is-placeholder');
      }
      const profileSocialLinks = renderTeamSocialLinks(member);
      if (profileSocialLinks) content.appendChild(profileSocialLinks);
      if (!imageUrl || !member.name) {
        const note = document.createElement('span');
        note.className = 'leader-profile-note';
        note.textContent = 'PROFILE DETAILS BEING PREPARED';
        content.appendChild(note);
      }
      card.append(imagePanel, content);
      target.appendChild(card);
    });
  };
  renderLeaderCards('team-advisors', teamData.advisors, 'BOARD OF ADVISORS');
  renderLeaderCards('team-administrator', teamData.administrator, 'ADMINISTRATION');
  renderLeaderCards('team-executive', teamData.executive, 'EXECUTIVE COUNCIL');
  renderLeaderCards('team-staff', teamData.staff, 'STAFF MEMBER');
  const staffTarget = document.getElementById('team-staff');
  if (staffTarget && staffTarget.children.length === 0) {
    const emptyState = document.createElement('p');
    emptyState.className = 'staff-empty-state';
    emptyState.textContent = 'Staff profiles will be added here as the academy shares approved details.';
    staffTarget.appendChild(emptyState);
  }

  // Render student video reviews from approved URLs in student-reviews.js.
  // Keep the section hidden until at least one valid video is configured.
  const reviewsSection = document.getElementById("student-reviews");
  const reviewsGrid = document.getElementById("student-review-grid");
  const reviewsEmpty = document.getElementById("testimonials-empty");
  const reviews = Array.isArray(window.TEETOP_STUDENT_REVIEWS) ? window.TEETOP_STUDENT_REVIEWS : [];

  const safeHttpUrl = (value) => {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
      const parsed = new URL(value.trim());
      return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : "";
    } catch (_) { return ""; }
  };

  const reviewVideoSource = (rawUrl) => {
    const safeUrl = safeHttpUrl(rawUrl);
    if (!safeUrl) return null;
    try {
      const url = new URL(safeUrl);
      const host = url.hostname.replace(/^www\./, "").toLowerCase();
      if (host === "youtu.be") {
        const id = url.pathname.split("/").filter(Boolean)[0];
        return id ? { type: "embed", src: "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?rel=0" } : null;
      }
      if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
        const parts = url.pathname.split("/").filter(Boolean);
        const id = url.searchParams.get("v") || (parts[0] === "embed" || parts[0] === "shorts" ? parts[1] : "");
        return id ? { type: "embed", src: "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?rel=0" } : null;
      }
      if (host === "vimeo.com" || host === "player.vimeo.com") {
        const id = url.pathname.split("/").filter(Boolean).find(part => /^\d+$/.test(part));
        return id ? { type: "embed", src: "https://player.vimeo.com/video/" + id } : null;
      }
      if (host === "streamable.com") {
        const parts = url.pathname.split("/").filter(Boolean);
        const id = parts[0] === "o" || parts[0] === "e" ? parts[1] : parts[0];
        return id && /^[a-zA-Z0-9]+$/.test(id)
          ? { type: "embed", src: "https://streamable.com/o/" + encodeURIComponent(id) }
          : null;
      }
      return { type: "file", src: safeUrl };
    } catch (_) { return null; }
  };

  if (reviewsSection && reviewsGrid) {
    reviews.forEach((review) => {
      if (!review || typeof review !== "object") return;
      const source = reviewVideoSource(review.videoUrl);
      if (!source) return;
      const card = document.createElement("article");
      card.className = "student-review-card";
      const media = document.createElement("div");
      media.className = "student-review-media";
      if (source.type === "file") {
        const video = document.createElement("video");
        video.controls = true;
        video.preload = "none";
        video.playsInline = true;
        video.src = source.src;
        const poster = safeHttpUrl(review.posterUrl);
        if (poster) video.poster = poster;
        video.setAttribute("aria-label", "Student video review");
        media.appendChild(video);
      } else {
        const frame = document.createElement("iframe");
        frame.src = source.src;
        frame.title = typeof review.title === "string" && review.title.trim()
          ? review.title.trim()
          : "Student video review";
        frame.loading = "lazy";
        frame.referrerPolicy = "strict-origin-when-cross-origin";
        frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        frame.allowFullscreen = true;
        media.appendChild(frame);
      }
      const info = document.createElement("div");
      info.className = "student-review-info";
      const label = document.createElement("span");
      label.className = "student-review-label";
      label.textContent = typeof review.label === "string" && review.label.trim()
        ? review.label.trim()
        : "Student video review";
      info.appendChild(label);
      const title = document.createElement("h3");
      title.textContent = typeof review.title === "string" && review.title.trim()
        ? review.title.trim()
        : (typeof review.studentName === "string" && review.studentName.trim() ? review.studentName.trim() : "A Teetop Orb learner");
      info.appendChild(title);
      if (typeof review.description === "string" && review.description.trim()) {
        const description = document.createElement("p");
        description.className = "student-review-description";
        description.textContent = review.description.trim();
        info.appendChild(description);
      }
      if (typeof review.programme === "string" && review.programme.trim()) {
        const programme = document.createElement("p");
        programme.className = "student-review-programme";
        programme.textContent = review.programme.trim();
        info.appendChild(programme);
      }
      if (typeof review.quote === "string" && review.quote.trim()) {
        const quote = document.createElement("p");
        quote.className = "student-review-quote";
        quote.textContent = review.quote.trim();
        info.appendChild(quote);
      }
      card.append(media, info);
      reviewsGrid.appendChild(card);
    });
    if (reviewsGrid.children.length > 0) {
      reviewsSection.hidden = false;
      reviewsSection.querySelectorAll(".reveal").forEach((item) => item.classList.add("is-visible"));
      if (reviewsEmpty) reviewsEmpty.hidden = true;
    }
  }


  const copyPaymentButton = document.querySelector('[data-copy-payment]');
  if (copyPaymentButton) {
    copyPaymentButton.addEventListener('click', async () => {
      const paymentText = 'Account Name: Teetop Orb\nAccount Number: 9061195469\nBank: Moniepoint';
      const feedback = document.querySelector('[data-copy-feedback]');
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(paymentText);
        } else {
          const helper = document.createElement('textarea');
          helper.value = paymentText;
          helper.setAttribute('readonly', '');
          helper.style.position = 'fixed';
          helper.style.opacity = '0';
          document.body.appendChild(helper);
          helper.select();
          const copied = document.execCommand('copy');
          helper.remove();
          if (!copied) throw new Error('Clipboard unavailable');
        }
        if (feedback) feedback.textContent = 'Payment details copied.';
        copyPaymentButton.textContent = 'Copied ✓';
      } catch (_) {
        if (feedback) feedback.textContent = 'Please copy the account details manually.';
      }
    });
  }

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  // Load the shared student review experience on every page using this shell.
  const loadStudentReviews = () => {
    const reviewScript = document.createElement('script');
    reviewScript.src = new URL('reviews.js?v=20261210-review-form-feedback-v4', document.baseURI).href;
    reviewScript.defer = true;
    document.body.append(reviewScript);
  };
  if (window.TEETOP_REVIEWS_CONFIG) {
    loadStudentReviews();
  } else {
    const configScript = document.createElement('script');
    configScript.src = new URL('reviews-config.js?v=20261210-review-form-feedback-v4', document.baseURI).href;
    configScript.addEventListener('load', loadStudentReviews, { once: true });
    configScript.addEventListener('error', () => console.error('Teetop Orb review configuration could not be loaded.'), { once: true });
    document.head.append(configScript);
  }
})();
