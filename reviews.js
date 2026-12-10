(() => {
  'use strict';

  const config = window.TEETOP_REVIEWS_CONFIG || {};
  const supabaseUrl = String(config.supabaseUrl || '').replace(/\/$/, '');
  const anonKey = String(config.supabaseAnonKey || '');
  const functionName = String(config.submitFunctionName || 'submit-review');
  const programmes = [
    'Computer Literacy & Microsoft Office Applications',
    'Web Design (E-commerce)',
    'Web Design (Coding)',
    'Graphics Design & Photoshop',
    'Content Creation & Digital Storytelling',
    'Branding, Graphic Production & Printing',
    'Digital Marketing & Product Design',
    'Business Startup & Entrepreneurship',
    'Virtual Assistant Training',
    'Business Registration, Trademark & Compliance Training',
    'Professional Writing & Business Communication',
    'Leadership & Professional Development',
    'Career Coaching & Development',
    'Freelancing & Remote Work',
    'Mentorship Hub',
    'HND to B.Sc. Conversion Programme'
  ];

  const courseByPath = {
    '/computer-literacy.html': programmes[0],
    '/web-design-ecommerce.html': programmes[1],
    '/web-design-coding.html': programmes[2],
    '/graphic-design.html': programmes[3],
    '/content-creation-digital-storytelling.html': programmes[4],
    '/branding-graphic-production-printing.html': programmes[5],
    '/digital-marketing.html': programmes[6],
    '/business-startup.html': programmes[7],
    '/virtual-assistant-training.html': programmes[8],
    '/business-registration-trademark-compliance.html': programmes[9],
    '/professional-writing-business-communication.html': programmes[10],
    '/leadership-professional-development.html': programmes[11],
    '/career-coach.html': programmes[12],
    '/freelancing-remote-work.html': programmes[13],
    '/mentorship-hub.html': programmes[14],
    '/hnd-to-bsc.html': programmes[15]
  };

  const currentPath = window.location.pathname.toLowerCase();
  const currentProgramme = courseByPath[currentPath] || '';
  const hasBackend = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(supabaseUrl) && anonKey.length > 20;

  const byId = (id) => document.getElementById(id);
  const setText = (node, value) => { if (node) node.textContent = value; };
  // Publishable keys are API keys, not JWTs: send them only via apikey.
  const apiHeaders = { apikey: anonKey };

  const addGlobalReviewPrompt = () => {
    const existingPrompt = document.querySelector('.reviews-global-prompt');
    if (existingPrompt) {
      const writeLink = existingPrompt.querySelector('[data-review-write-link]');
      if (writeLink && currentProgramme) {
        writeLink.href = 'reviews.html?programme=' + encodeURIComponent(currentProgramme) + '#write-a-review';
      }
      return;
    }
    if (!document.querySelector('main') || currentPath.endsWith('/reviews.html') || currentPath.endsWith('/review-admin.html') || currentPath.endsWith('/index.html') || currentPath === '/') return;
    const footer = document.querySelector('.site-footer');
    if (!footer || !footer.parentNode) return;
    const section = document.createElement('section');
    section.className = 'reviews-global-prompt';
    const inner = document.createElement('div');
    inner.className = 'container reviews-global-prompt-inner';
    const copy = document.createElement('div');
    copy.className = 'reviews-global-prompt-copy';
    const kicker = document.createElement('span');
    kicker.className = 'eyebrow eyebrow-light';
    kicker.textContent = 'STUDENT VOICES';
    const heading = document.createElement('h2');
    heading.textContent = currentProgramme ? 'Studied this programme?' : 'Learnt with Teetop Orb?';
    const paragraph = document.createElement('p');
    paragraph.textContent = currentProgramme
      ? 'Share your experience with ' + currentProgramme + ' and help future learners make an informed choice.'
      : 'Read learner feedback or share your own experience with the Academy.';
    copy.append(kicker, heading, paragraph);
    const actions = document.createElement('div');
    actions.className = 'reviews-global-prompt-actions';
    const link = document.createElement('a');
    link.className = 'button button-orange';
    link.href = 'reviews.html' + (currentProgramme ? '?programme=' + encodeURIComponent(currentProgramme) : '') + '#write-a-review';
    link.textContent = 'Write a review →';
    const stats = document.createElement('div');
    stats.className = 'reviews-global-stats';
    const average = document.createElement('strong');
    average.id = 'site-review-average';
    average.textContent = '—';
    const count = document.createElement('small');
    count.id = 'site-review-total';
    count.textContent = 'student reviews';
    stats.append(average, count);
    const browse = document.createElement('a');
    browse.className = 'reviews-global-text-link';
    browse.href = 'reviews.html';
    browse.textContent = 'Read student reviews ↗';
    actions.append(link, browse);
    inner.append(copy, stats, actions);
    section.append(inner);
    footer.parentNode.insertBefore(section, footer);
  };

  const addProgrammeOptions = () => {
    const selects = document.querySelectorAll('#student-review-form select[name="programme"], [data-review-programme]');
    const requested = new URLSearchParams(window.location.search).get('programme') || currentProgramme;
    selects.forEach((select) => {
      const existing = new Set(Array.from(select.options).map((option) => option.value));
      programmes.forEach((programme) => {
        if (existing.has(programme)) return;
        const option = document.createElement('option');
        option.value = programme;
        option.textContent = programme;
        select.append(option);
      });
      if (requested && programmes.includes(requested)) select.value = requested;
    });
  };
  const makeReviewCard = (review) => {
    const card = document.createElement('article');
    card.className = 'review-public-card';
    const top = document.createElement('div');
    top.className = 'review-public-card-top';
    const stars = document.createElement('span');
    stars.className = 'review-card-stars';
    stars.setAttribute('aria-label', Number(review.rating) + ' out of 5 stars');
    stars.textContent = '★'.repeat(Number(review.rating)) + '☆'.repeat(5 - Number(review.rating));
    const date = document.createElement('time');
    date.className = 'review-public-date';
    const created = new Date(review.created_at);
    date.dateTime = Number.isNaN(created.getTime()) ? '' : created.toISOString();
    date.textContent = Number.isNaN(created.getTime()) ? '' : created.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    top.append(stars, date);

    const quote = document.createElement('p');
    quote.className = 'review-public-copy';
    quote.textContent = '“' + String(review.review_text || '') + '”';

    const footer = document.createElement('div');
    footer.className = 'review-public-card-footer';
    const name = document.createElement('strong');
    name.textContent = String(review.student_name || 'Teetop Orb learner');
    const programme = document.createElement('span');
    programme.textContent = String(review.programme || '');
    footer.append(name, programme);
    card.append(top, quote, footer);
    return card;
  };

  let allReviews = [];
  const renderCards = (target, items) => {
    if (!target) return;
    target.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'reviews-empty-state';
      const title = document.createElement('strong');
      title.textContent = 'No published reviews yet.';
      const copy = document.createElement('p');
      copy.textContent = 'Be one of the first learners to share an honest experience.';
      empty.append(title, copy);
      target.append(empty);
      return;
    }
    items.forEach((review) => target.append(makeReviewCard(review)));
  };

  const applyFilter = () => {
    const filter = byId('reviews-filter');
    const grid = byId('review-card-grid');
    if (!grid) return;
    const selected = filter ? filter.value : '';
    const items = selected ? allReviews.filter((review) => review.programme === selected) : allReviews;
    renderCards(grid, items);
    setText(byId('reviews-list-status'), items.length + (items.length === 1 ? ' review shown.' : ' reviews shown.'));
  };

  const loadPublishedReviews = async () => {
    const homeGrid = byId('home-review-grid');
    const reviewGrid = byId('review-card-grid');
    const globalAverage = byId('site-review-average');
    const needsCards = Boolean(homeGrid || reviewGrid);
    if (!needsCards && !globalAverage) return;

    if (!hasBackend) {
      const message = 'The secure review database is not connected yet. Published student reviews will appear here after setup.';
      if (homeGrid) setText(homeGrid.querySelector('.reviews-loading'), message);
      if (reviewGrid) setText(reviewGrid.querySelector('.reviews-loading'), message);
      setText(byId('reviews-average'), '—');
      setText(byId('reviews-total'), '—');
      setText(byId('home-review-average'), '—');
      setText(byId('home-review-total'), '—');
      setText(globalAverage, '—');
      setText(byId('site-review-total'), 'Student reviews');
      return;
    }

    try {
      const requests = [
        fetch(supabaseUrl + '/rest/v1/rpc/get_public_review_stats', {
          method: 'POST',
          headers: { ...apiHeaders, 'Content-Type': 'application/json' },
          body: '{}',
          cache: 'no-store'
        })
      ];
      if (needsCards) {
        requests.push(fetch(supabaseUrl + '/rest/v1/student_reviews?select=id,student_name,programme,rating,review_text,created_at&status=eq.published&order=created_at.desc&limit=120', { headers: apiHeaders, cache: 'no-store' }));
      }
      const responses = await Promise.all(requests);
      const statsResponse = responses[0];
      const reviewResponse = needsCards ? responses[1] : null;
      if (reviewResponse && !reviewResponse.ok) throw new Error('Reviews could not be loaded.');
      allReviews = reviewResponse ? await reviewResponse.json() : [];
      const statsData = statsResponse.ok ? await statsResponse.json() : null;
      const stats = Array.isArray(statsData) ? statsData[0] : statsData;
      const total = stats && Number.isFinite(Number(stats.total_reviews)) ? Number(stats.total_reviews) : allReviews.length;
      const average = total > 0 && stats && Number.isFinite(Number(stats.average_rating)) ? Number(stats.average_rating).toFixed(1) : (allReviews.length ? (allReviews.reduce((sum, item) => sum + Number(item.rating), 0) / allReviews.length).toFixed(1) : '—');

      setText(byId('reviews-average'), average);
      setText(byId('reviews-total'), String(total));
      setText(byId('home-review-average'), average);
      setText(byId('home-review-total'), String(total));
      setText(globalAverage, average);
      setText(byId('site-review-total'), total + (total === 1 ? ' student review' : ' student reviews'));
      const filter = byId('reviews-filter');
      if (filter && filter.options.length <= 1) {
        programmes.forEach((programme) => {
          const option = document.createElement('option');
          option.value = programme;
          option.textContent = programme;
          filter.append(option);
        });
      }
      if (homeGrid) renderCards(homeGrid, allReviews.slice(0, 3));
      if (reviewGrid) applyFilter();
    } catch (error) {
      if (homeGrid) setText(homeGrid.querySelector('.reviews-loading'), 'We could not load student reviews at the moment. Please try again later.');
      if (reviewGrid) setText(reviewGrid.querySelector('.reviews-loading'), 'We could not load student reviews at the moment. Please refresh the page.');
      setText(byId('reviews-list-status'), error.message || 'Reviews are temporarily unavailable.');
    }
  };
  const setupSubmissionForm = () => {
    const forms = document.querySelectorAll('#student-review-form, [data-student-review-form]');
    if (!forms.length) return;

    forms.forEach((form) => {
      const submit = form.querySelector('[data-review-submit], #review-submit');
      const status = form.querySelector('[data-review-status], #review-form-status');
      const turnstileContainer = form.querySelector('[data-review-turnstile], #review-turnstile');
      if (!submit || !status || !turnstileContainer) return;

      let turnstileToken = '';
      let widgetId = null;
      submit.disabled = false;

      const setStatus = (message, isError = false) => {
        setText(status, message);
        status.classList.toggle('is-error', isError);
      };

      const showTurnstileError = (errorCode) => {
        turnstileToken = '';
        const code = String(errorCode || '');
        let message = 'The security check could not be completed. Please reload the page and try again.';
        if (code === '110100' || code === '110110' || code === '400020') {
          message = 'The Cloudflare security key is invalid or not active. Please contact the Academy.';
        } else if (code === '110200') {
          message = 'Cloudflare has not authorised this website address. Allow teetoporb.com and www.teetoporb.com in the Turnstile widget settings.';
        } else if (code === '400070') {
          message = 'The Cloudflare security widget has been disabled. Please contact the Academy.';
        } else if (code === '200500') {
          message = 'Your browser or network could not load Cloudflare security protection. Allow challenges.cloudflare.com, then reload this page.';
        } else if (code) {
          message = 'Cloudflare security check error (' + code + '). Please reload the page or try another browser.';
        }
        setStatus(message, true);
        submit.disabled = false;
        return true;
      };

      const onToken = (token) => {
        turnstileToken = String(token || '');
        submit.disabled = false;
        if (turnstileToken) setStatus('Security check complete. You can submit your review.');
      };

      const onExpired = () => {
        turnstileToken = '';
        submit.disabled = false;
        setStatus('The security check expired. Please complete it again.', true);
      };

      const renderWidget = () => {
        if (!window.turnstile || widgetId !== null) return;
        try {
          widgetId = window.turnstile.render(turnstileContainer, {
            sitekey: String(config.turnstileSiteKey || ''),
            action: 'student_review',
            callback: onToken,
            'expired-callback': onExpired,
            'timeout-callback': onExpired,
            'unsupported-callback': () => {
              setStatus('This browser cannot complete Cloudflare security verification. Please use an updated browser.', true);
              return true;
            },
            'error-callback': showTurnstileError
          });
        } catch (error) {
          console.error('Teetop review Turnstile rendering failed:', error);
          showTurnstileError('');
        }
      };

      const loadTurnstile = () => {
        if (!hasBackend) {
          setStatus('The review database is not connected. Please contact the Academy.', true);
          return;
        }
        if (!String(config.turnstileSiteKey || '').trim()) {
          setStatus('The security check is not configured yet. Please contact the Academy.', true);
          return;
        }
        if (window.turnstile) {
          renderWidget();
          return;
        }

        setStatus('Loading security check…');
        const loadFailed = () => setStatus('Cloudflare security protection could not load. Allow challenges.cloudflare.com and reload this page.', true);
        const existing = document.querySelector('script[data-teetop-turnstile]');
        if (existing) {
          existing.addEventListener('load', renderWidget, { once: true });
          existing.addEventListener('error', loadFailed, { once: true });
        } else {
          const script = document.createElement('script');
          script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
          script.async = true;
          script.defer = true;
          script.dataset.teetopTurnstile = 'true';
          script.addEventListener('load', renderWidget, { once: true });
          script.addEventListener('error', loadFailed, { once: true });
          document.head.append(script);
        }
        window.setTimeout(() => {
          if (!window.turnstile) {
            setStatus('Cloudflare security protection is taking too long to load. Check your connection or browser extensions, then reload.', true);
          }
        }, 10000);
      };

      setStatus('The security check loads as you reach this form.');
      form.addEventListener('focusin', loadTurnstile, { once: true });
      form.addEventListener('pointerdown', loadTurnstile, { once: true });
      if ('IntersectionObserver' in window) {
        const securityObserver = new IntersectionObserver((entries, observer) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              observer.unobserve(entry.target);
              loadTurnstile();
            }
          });
        }, { rootMargin: '260px 0px' });
        securityObserver.observe(turnstileContainer);
      } else {
        loadTurnstile();
      }
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        if (!hasBackend) {
          setStatus('The review service is not fully configured. Please contact the Academy.', true);
          return;
        }
        if (!turnstileToken) {
          setStatus('Please complete the Cloudflare security check above before submitting your review.', true);
          turnstileContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }

        const values = new FormData(form);
        const payload = {
          studentName: String(values.get('studentName') || '').trim(),
          programme: String(values.get('programme') || '').trim(),
          rating: Number(values.get('rating')),
          reviewText: String(values.get('reviewText') || '').trim(),
          consent: values.get('consent') === 'on',
          website: String(values.get('website') || ''),
          turnstileToken
        };

        submit.disabled = true;
        submit.textContent = 'Submitting…';
        setStatus('Sending your review securely…');
        try {
          const response = await fetch(supabaseUrl + '/functions/v1/' + encodeURIComponent(functionName), {
            method: 'POST',
            headers: { ...apiHeaders, 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.error || 'Your review could not be submitted. Please try again.');
          form.reset();
          turnstileToken = '';
          if (window.turnstile && widgetId !== null) window.turnstile.reset(widgetId);
          setStatus('Thank you. Your review has been published.');
          await loadPublishedReviews();
        } catch (error) {
          setStatus(error.message || 'Your review could not be submitted. Please try again.', true);
          if (window.turnstile && widgetId !== null) window.turnstile.reset(widgetId);
          turnstileToken = '';
        } finally {
          submit.disabled = false;
          submit.innerHTML = 'Submit my review <span>→</span>';
        }
      });
    });
  };
  const initialise = () => {
    addGlobalReviewPrompt();
    addProgrammeOptions();
    const filter = byId('reviews-filter');
    if (filter) filter.addEventListener('change', applyFilter);
    loadPublishedReviews();
    setupSubmissionForm();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialise, { once: true });
  else initialise();
})();