/* core.js — helpers, saved progress, header, router */
(function () {
  'use strict';
  const App = (window.App = {});
  const TERMS = window.VOCAB;
  App.TERMS = TERMS;
  App.BY_ID = Object.fromEntries(TERMS.map((t) => [t.id, t]));

  /* ---------- tiny DOM helper ---------- */
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v; // only ever used for the static icon set
      else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(kid));
    }
    return el;
  }
  App.h = h;

  const ICONS = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
    cards: '<rect x="2.5" y="6" width="15" height="13" rx="2"/><path d="M6.5 3h13a2 2 0 0 1 2 2v11"/>',
    match: '<rect x="2.5" y="4" width="7" height="6" rx="1.5"/><rect x="14.5" y="14" width="7" height="6" rx="1.5"/><path d="M9.5 7h2.5a2.5 2.5 0 0 1 2.5 2.5V14"/>',
    quiz: '<circle cx="12" cy="12" r="9.5"/><path d="M9.2 9.2a2.9 2.9 0 1 1 4.6 2.3c-1 .7-1.8 1.2-1.8 2.5"/><path d="M12 17.5h.01"/>',
    apply: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    type: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    tf: '<path d="M3.5 11.5l3.8 3.8L13 8"/><path d="M15.5 14.5l5 5M20.5 14.5l-5 5"/>',
    scramble: '<path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/>',
    test: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9z"/><path d="M8.5 14l2.3 2.3 4.2-4.6"/>',
    glossary: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5v-17"/><path d="M9 7h7"/>',
    flame: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.2 1 2 2 2 0-3-1-5 1-8z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    sound: '<path d="M4 9.5v5h3.5l5 4v-13l-5 4z"/><path d="M16 9a4.5 4.5 0 0 1 0 6"/><path d="M18.5 6.5a8 8 0 0 1 0 11"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4"/>',
    flip: '<path d="M4 8h13l-3-3"/><path d="M20 16H7l3 3"/>'
  };
  App.icon = (name, cls) =>
    h('span', {
      class: 'ico' + (cls ? ' ' + cls : ''),
      'aria-hidden': 'true',
      html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[name] + '</svg>'
    });

  /* ---------- random helpers ---------- */
  App.shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  App.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  /* ---------- saved progress ---------- */
  const KEY = 'imperialism-vocab:v1';
  const fresh = () => ({ v: 1, terms: {}, xp: 0, streak: 0, lastDay: null, best: { match: null, test: null }, prefs: {}, unit: {}, done: {} });
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.v === 1) return Object.assign(fresh(), s, { best: Object.assign({ match: null, test: null }, s.best), prefs: s.prefs || {}, unit: s.unit || {}, done: s.done || {} });
    } catch (e) { /* ignore */ }
    return fresh();
  }
  let store = load();
  App.store = () => store;
  App.save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* private mode */ } };
  App.resetProgress = () => {
    const prefs = store.prefs;
    store = fresh();
    store.prefs = prefs;
    App.save();
    App.updateHeader();
  };

  const dayKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function touchStreak() {
    const today = dayKey(new Date());
    if (store.lastDay === today) return;
    const y = new Date(); y.setDate(y.getDate() - 1);
    store.streak = store.lastDay === dayKey(y) ? store.streak + 1 : 1;
    store.lastDay = today;
  }
  App.streakNow = () => {
    if (!store.lastDay) return 0;
    const y = new Date(); y.setDate(y.getDate() - 1);
    return store.lastDay === dayKey(new Date()) || store.lastDay === dayKey(y) ? store.streak : 0;
  };

  /* Mastery: each term has a score 0-4. Right answers go up, wrong answers go down. */
  App.recordAnswer = (id, correct, opts) => {
    const o = Object.assign({ cap: 4, xp: 10 }, opts);
    const r = (store.terms[id] = store.terms[id] || { score: 0, right: 0, wrong: 0 });
    if (correct) {
      r.right++;
      r.score = Math.max(r.score, Math.min(o.cap, r.score + 1));
      store.xp += o.xp;
    } else {
      r.wrong++;
      r.score = Math.max(0, r.score - 1);
    }
    touchStreak();
    App.save();
    App.updateHeader();
  };
  App.markDone = (id) => { if (!store.done[id]) { store.done[id] = 1; App.save(); } };
  App.markUnit = (uid) => { if (uid && !store.unit[uid]) { store.unit[uid] = 1; App.save(); } };
  App.addXp = (n) => { store.xp += n; App.save(); App.updateHeader(); };
  App.statusOf = (id) => {
    const r = store.terms[id];
    if (!r) return 'new';
    if (r.score >= 4) return 'mastered';
    if (r.score >= 2) return 'getting';
    return 'learning';
  };
  App.STATUS_LABEL = { new: 'New', learning: 'Learning', getting: 'Getting there', mastered: 'Mastered' };
  App.unmasteredIds = () => TERMS.filter((t) => App.statusOf(t.id) !== 'mastered').map((t) => t.id);

  /* ---------- speech ---------- */
  App.canSpeak = 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
  App.speak = (text) => {
    if (!App.canSpeak) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  };

  /* ---------- announcements ---------- */
  App.announce = (msg) => {
    const el = document.getElementById('live');
    el.textContent = '';
    setTimeout(() => { el.textContent = msg; }, 30);
  };

  /* ---------- header ---------- */
  function effectiveTheme() {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr) return attr;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  App.updateHeader = () => {
    const s = App.streakNow();
    const sc = document.getElementById('streak-chip');
    sc.replaceChildren(App.icon('flame'), h('span', null, s + (s === 1 ? ' day' : ' days')));
    sc.setAttribute('aria-label', 'Study streak: ' + s + (s === 1 ? ' day' : ' days'));
    const xc = document.getElementById('xp-chip');
    xc.replaceChildren(App.icon('star'), h('span', null, String(store.xp)), h('span', { class: 'xp-label' }, ' XP'));
    xc.setAttribute('aria-label', store.xp + ' experience points');
    const tb = document.getElementById('theme-btn');
    const dark = effectiveTheme() === 'dark';
    tb.replaceChildren(App.icon(dark ? 'sun' : 'moon'));
    tb.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  };
  App.initHeader = () => {
    document.getElementById('theme-btn').addEventListener('click', () => {
      const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      store.prefs.theme = next;
      App.save();
      App.updateHeader();
    });
    App.updateHeader();
  };

  /* ---------- router ---------- */
  const views = {};
  let cleanups = [];
  App.register = (name, fn, title) => { views[name] = { fn, title }; };
  App.onLeave = (fn) => cleanups.push(fn);

  // True when keyboard focus is on something that handles Space/Enter itself.
  App.isInteractive = (el) => !!(el && el.closest && el.closest('button, a[href], input, select, textarea, summary'));

  // One keyboard listener; the active view/question sets App.keyHandler.
  App.keyHandler = null;
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (App.keyHandler) App.keyHandler(e);
  });

  App.route = () => {
    cleanups.forEach((f) => { try { f(); } catch (e) { /* ignore */ } });
    cleanups = [];
    App.keyHandler = null;
    if (App.canSpeak) window.speechSynthesis.cancel();
    const raw = location.hash.replace(/^#\/?/, '');
    const [name, query] = raw.split('?');
    const view = views[name] || views[''];
    const params = new URLSearchParams(query || '');
    const root = document.getElementById('view');
    root.replaceChildren();
    view.fn(root, params);
    document.title = (view.title ? view.title + ' · ' : '') + 'Imperialism Vocabulary';
    if (!params.get('t')) {
      window.scrollTo(0, 0);
      const heading = root.querySelector('h1');
      if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); }
    }
    App.updateHeader();
  };
})();
