(() => {
  'use strict';
  const ready = (callback) => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', callback, { once: true });
    else callback();
  };

  ready(() => {
    const root = document.getElementById('review-admin-dashboard');
    if (!root) return;

    const config = window.TEETOP_REVIEWS_CONFIG || {};
    const baseUrl = String(config.supabaseUrl || '').replace(/\/$/, '');
    const anonKey = String(config.supabaseAnonKey || '');
    const sessionKey = 'teetop-review-admin-session';
    const getSession = () => {
      try { return JSON.parse(sessionStorage.getItem(sessionKey) || 'null'); } catch (_) { return null; }
    };
    const saveSession = (session) => sessionStorage.setItem(sessionKey, JSON.stringify(session));
    const clearSession = () => sessionStorage.removeItem(sessionKey);
    const el = (id) => document.getElementById(id);
    const loginPanel = el('review-admin-login-panel');
    const loginForm = el('review-admin-login-form');
    const dashboard = el('review-admin-dashboard');
    const loginStatus = el('review-admin-login-status');
    const adminStatus = el('review-admin-status');
    let reviews = [];

    const request = async (path, options = {}, sessionOverride = undefined) => {
      const { omitAuthorization = false, ...fetchOptions } = options;
      const session = sessionOverride === undefined ? getSession() : sessionOverride;
      if (!baseUrl || !anonKey) throw new Error('The Supabase review configuration has not been completed.');
      const headers = { apikey: anonKey };
      if (!omitAuthorization && session && session.access_token) {
        headers.Authorization = 'Bearer ' + session.access_token;
      }
      Object.assign(headers, fetchOptions.headers || {});
      const response = await fetch(baseUrl + path, { ...fetchOptions, headers });
      const text = await response.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch (_) { data = text; }
      if (!response.ok) throw new Error((data && (data.msg || data.message || data.error_description)) || 'The request could not be completed.');
      return data;
    };

    const refreshSession = async () => {
      const session = getSession();
      if (!session || !session.refresh_token) return null;
      if (session.expires_at && session.expires_at > Math.floor(Date.now() / 1000) + 60) return session;
      const refreshed = await request('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        omitAuthorization: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: session.refresh_token })
      }, null);
      refreshed.expires_at = Math.floor(Date.now() / 1000) + Number(refreshed.expires_in || 3600);
      saveSession(refreshed);
      return refreshed;
    };

    const authRequest = async (path, options = {}) => {
      const session = await refreshSession();
      if (!session) throw new Error('Please sign in again.');
      return request(path, options, session);
    };

    const setStatus = (message, isError = false) => {
      if (!adminStatus) return;
      adminStatus.textContent = message;
      adminStatus.classList.toggle('is-error', isError);
    };

    const make = (tag, className, value) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (value !== undefined) node.textContent = value;
      return node;
    };

    const renderReviews = () => {
      const list = el('review-admin-list');
      const filter = el('review-admin-filter').value;
      list.replaceChildren();
      const visible = reviews.filter((review) => filter === 'all' || review.status === filter);
      if (!visible.length) {
        list.append(make('p', 'reviews-empty-state', 'No reviews match this filter yet.'));
        return;
      }
      visible.forEach((review) => {
        const card = make('article', 'review-admin-card');
        const top = make('div', 'review-admin-card-top');
        const identity = make('div', 'review-admin-identity');
        identity.append(make('h3', '', review.student_name), make('p', '', review.programme));
        const status = make('span', 'review-status-pill status-' + review.status, review.status === 'published' ? 'Published' : 'Hidden');
        top.append(identity, status);

        const stars = make('div', 'review-card-stars', '★'.repeat(Number(review.rating)) + '☆'.repeat(5 - Number(review.rating)));
        const body = make('p', 'review-admin-card-copy', review.review_text);
        const date = make('small', 'review-admin-date', new Date(review.created_at).toLocaleString());
        const actions = make('div', 'review-admin-card-actions');
        const toggle = make('button', 'button button-blue', review.status === 'published' ? 'Hide review' : 'Publish review');
        toggle.type = 'button';
        toggle.addEventListener('click', () => updateStatus(review.id, review.status === 'published' ? 'hidden' : 'published'));
        const remove = make('button', 'button button-danger', 'Delete');
        remove.type = 'button';
        remove.addEventListener('click', () => deleteReview(review.id));
        actions.append(toggle, remove);
        card.append(top, stars, body, date, actions);
        list.append(card);
      });
    };

    const loadReviews = async () => {
      setStatus('Loading reviews…');
      try {
        const data = await authRequest('/rest/v1/student_reviews?select=id,student_name,programme,rating,review_text,status,created_at&order=created_at.desc&limit=500');
        reviews = Array.isArray(data) ? data : [];
        const published = reviews.filter((item) => item.status === 'published');
        const hidden = reviews.filter((item) => item.status === 'hidden');
        const average = published.length ? (published.reduce((sum, item) => sum + Number(item.rating), 0) / published.length).toFixed(1) : '—';
        el('admin-total').textContent = String(reviews.length);
        el('admin-published').textContent = String(published.length);
        el('admin-hidden').textContent = String(hidden.length);
        el('admin-average').textContent = average;
        renderReviews();
        setStatus('Reviews are up to date.');
      } catch (error) {
        setStatus(error.message, true);
        if (/sign in again|JWT|token/i.test(error.message)) {
          clearSession();
          showLogin();
        }
      }
    };

    const updateStatus = async (id, status) => {
      setStatus('Updating review…');
      try {
        await authRequest('/rest/v1/student_reviews?id=eq.' + encodeURIComponent(id), {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
          body: JSON.stringify({ status })
        });
        await loadReviews();
      } catch (error) { setStatus(error.message, true); }
    };

    const deleteReview = async (id) => {
      if (!window.confirm('Delete this review permanently? This cannot be undone.')) return;
      setStatus('Deleting review…');
      try {
        await authRequest('/rest/v1/student_reviews?id=eq.' + encodeURIComponent(id), {
          method: 'DELETE',
          headers: { Prefer: 'return=minimal' }
        });
        await loadReviews();
      } catch (error) { setStatus(error.message, true); }
    };

    const showLogin = () => {
      loginPanel.hidden = false;
      dashboard.hidden = true;
    };
    const showDashboard = async () => {
      try {
        const session = await refreshSession();
        if (!session) throw new Error('Please sign in again.');
        const profile = await request('/auth/v1/user', {}, session);
        const membership = profile && profile.id
          ? await request('/rest/v1/review_admins?select=user_id&user_id=eq.' + encodeURIComponent(profile.id), {}, session)
          : [];
        if (!Array.isArray(membership) || !membership.length) {
          throw new Error('This account is not authorised to manage student reviews.');
        }
        loginPanel.hidden = true;
        dashboard.hidden = false;
        el('review-admin-user').textContent = session && session.user && session.user.email ? 'Signed in as ' + session.user.email : 'Authorised administrator';
        await loadReviews();
      } catch (error) {
        clearSession();
        showLogin();
        loginStatus.textContent = error.message || 'Please sign in with an authorised review administrator account.';
      }
    };

    loginForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      loginStatus.textContent = '';
      const email = el('review-admin-email').value.trim();
      const password = el('review-admin-password').value;
      if (!baseUrl || !anonKey) {
        loginStatus.textContent = 'Supabase has not been connected yet. Complete the setup in REVIEWS-SETUP.md first.';
        return;
      }
      const button = loginForm.querySelector('button[type="submit"]');
      button.disabled = true;
      button.textContent = 'Signing in…';
      try {
        const session = await request('/auth/v1/token?grant_type=password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        }, null);
        session.expires_at = Math.floor(Date.now() / 1000) + Number(session.expires_in || 3600);
        saveSession(session);
        const profile = await request('/auth/v1/user', {}, session);
        if (!profile || !profile.id) throw new Error('The account could not be verified.');
        const membership = await request('/rest/v1/review_admins?select=user_id&user_id=eq.' + encodeURIComponent(profile.id), {}, session);
        if (!Array.isArray(membership) || !membership.length) {
          throw new Error('This account is not authorised to manage student reviews. Ask the project owner to grant review administrator access.');
        }
        await showDashboard();
      } catch (error) {
        clearSession();
        loginStatus.textContent = error.message || 'Sign-in failed. Check your details and administrator access.';
      } finally {
        button.disabled = false;
        button.textContent = 'Sign in';
      }
    });

    el('review-admin-logout').addEventListener('click', async () => {
      try { await authRequest('/auth/v1/logout', { method: 'POST' }); } catch (_) {}
      clearSession();
      showLogin();
      setStatus('');
    });
    el('review-admin-refresh').addEventListener('click', loadReviews);
    el('review-admin-filter').addEventListener('change', renderReviews);

    if (getSession()) showDashboard();
    else showLogin();
  });
})();