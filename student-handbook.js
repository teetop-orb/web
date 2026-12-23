(() => {
  'use strict';

  const ready = (callback) => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', callback, { once: true });
    else callback();
  };

  ready(() => {
    const form = document.getElementById('handbook-download-form');
    if (!form) return;

    const config = window.TEETOP_REVIEWS_CONFIG || {};
    const projectUrl = String(config.supabaseUrl || '').replace(/\/$/, '');
    const publishableKey = String(config.supabaseAnonKey || '');
    const siteKey = String(config.turnstileSiteKey || '');
    const emailInput = document.getElementById('handbook-email');
    const button = document.getElementById('handbook-submit');
    const status = document.getElementById('handbook-form-status');
    const honeypot = document.getElementById('handbook-website');

    let turnstileToken = '';
    let widgetId = null;
    let sending = false;
    let succeeded = false;

    const setStatus = (message, isError = false) => {
      status.textContent = message;
      status.classList.toggle('is-error', isError);
    };

    const updateButton = () => {
      button.disabled = sending || succeeded || !turnstileToken;
      if (sending) button.textContent = 'Sending handbook…';
      else if (succeeded) button.textContent = 'Handbook email sent ✓';
      else button.textContent = turnstileToken ? 'Email me the handbook' : 'Complete security check';
    };

    const resetSecurityCheck = () => {
      turnstileToken = '';
      updateButton();
      if (window.turnstile && widgetId !== null) {
        try { window.turnstile.reset(widgetId); } catch (_) {}
      }
    };

    const renderTurnstile = () => {
      if (!window.turnstile || !siteKey || widgetId !== null) return;
      try {
        widgetId = window.turnstile.render('#handbook-turnstile', {
          sitekey: siteKey,
          action: 'student_handbook',
          theme: 'light',
          callback: (token) => {
            turnstileToken = String(token || '');
            setStatus('Security check complete. Your handbook is ready to be emailed.');
            updateButton();
          },
          'expired-callback': () => {
            turnstileToken = '';
            setStatus('The security check expired. Please complete it again.', true);
            updateButton();
          },
          'error-callback': () => {
            turnstileToken = '';
            setStatus('The security check could not load. Refresh the page and try again.', true);
            updateButton();
          }
        });
      } catch (_) {
        setStatus('The security check could not be displayed. Please refresh the page.', true);
      }
    };

    const loadTurnstile = () => {
      if (!siteKey) {
        setStatus('The security check is not configured yet. Please try again later.', true);
        return;
      }
      if (window.turnstile) {
        renderTurnstile();
        return;
      }
      const existing = document.querySelector('script[data-handbook-turnstile]');
      if (existing) {
        existing.addEventListener('load', renderTurnstile, { once: true });
        existing.addEventListener('error', () => setStatus('The security check could not load. Please refresh the page.', true), { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.dataset.handbookTurnstile = 'true';
      script.addEventListener('load', renderTurnstile, { once: true });
      script.addEventListener('error', () => setStatus('The security check could not load. Please refresh the page.', true), { once: true });
      document.head.append(script);
    };

    if (!projectUrl || !publishableKey) {
      setStatus('The handbook request service is not configured yet. Please try again later.', true);
      button.disabled = true;
      return;
    }

    // Load the security widget only as the request area comes into view.
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          loadTurnstile();
        }
      }, { rootMargin: '180px 0px' });
      observer.observe(form);
    } else {
      loadTurnstile();
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (sending || succeeded) return;
      if (!form.reportValidity()) return;
      if (!turnstileToken) {
        setStatus('Please complete the security check first.', true);
        return;
      }

      const email = emailInput.value.trim().toLowerCase();
      sending = true;
      updateButton();
      setStatus('Sending the handbook to your inbox…');

      try {
        const response = await fetch(projectUrl + '/functions/v1/send-handbook', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: publishableKey
          },
          body: JSON.stringify({
            email,
            turnstileToken,
            website: honeypot.value.trim()
          })
        });

        const responseText = await response.text();
        let result = {};
        try { result = responseText ? JSON.parse(responseText) : {}; } catch (_) {}
        if (!response.ok || result.success !== true) {
          throw new Error(result.error || 'We could not send the handbook right now. Please try again.');
        }

        succeeded = true;
        emailInput.readOnly = true;
        setStatus(result.message || 'Your handbook has been emailed. Please check your inbox and spam folder.');
        updateButton();
      } catch (error) {
        setStatus(error instanceof Error ? error.message : 'The handbook could not be sent. Please try again.', true);
        resetSecurityCheck();
      } finally {
        sending = false;
        updateButton();
      }
    });
  });
})();
