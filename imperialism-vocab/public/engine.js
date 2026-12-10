/* engine.js — question generation, answer renderers, sessions, results */
(function () {
  'use strict';
  const { h, icon, shuffle, pick, TERMS, BY_ID } = App;

  /* ---------- answer checking ---------- */
  const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }
  /* 'exact' | 'close' (small typo, still counted right) | 'wrong' | 'empty' */
  function judge(input, term) {
    const a = norm(input), b = norm(term.term);
    if (!a) return 'empty';
    if (a === b) return 'exact';
    const max = b.length >= 12 ? 2 : 1;
    if (a.length >= 3 && lev(a, b) <= max) return 'close';
    return 'wrong';
  }

  /* ---------- question builders ---------- */
  function distractors(term, n) {
    const conf = shuffle((term.confusable || []).map((id) => BY_ID[id]).filter(Boolean));
    const wc = (t) => t.def.split(' ').length;
    // prefer other terms whose definition is about as long, so length never gives the answer away
    const rest = shuffle(TERMS.filter((t) => t.id !== term.id && !conf.includes(t))).sort((a, b) => Math.abs(wc(a) - wc(term)) - Math.abs(wc(b) - wc(term)) + (Math.random() - .5) * 8);
    return conf.slice(0, Math.min(2, n)).concat(rest).slice(0, n);
  }
  function rotating(map, key, len) {
    const s = map[key] || (map[key] = { start: Math.floor(Math.random() * len), n: 0 });
    const idx = (s.start + s.n) % len;
    s.n++;
    return idx;
  }

  /* Unit-review questions carry their own text; vocabulary questions look the term up. */
  const termFor = (q) => BY_ID[q.termId] || { term: q.topic, def: q.answer, contrast: null };

  const unitChoice = (topic, eyebrow, body, labels, why, uid) => ({
    uid, kind: 'unit', unit: true, termId: 'unit:' + topic, topic, type: 'choice', eyebrow, body, quote: true,
    choices: shuffle(labels.map((label, i) => ({ label, correct: i === 0 }))), correctLabel: labels[0], answer: why
  });
  const buildCause = (n) => shuffle(window.UNIT.cause).slice(0, n).map((x) => unitChoice('Cause and effect', 'Cause and effect: ' + x.ask, x.cause, x.c, x.why, 'c' + window.UNIT.cause.indexOf(x)));
  const buildCloze = (n) => shuffle(window.UNIT.cloze).slice(0, n).map((x) => unitChoice('Fill the gap', 'Which phrase completes the sentence?', x.s, x.c, x.why, 'z' + window.UNIT.cloze.indexOf(x)));
  function buildSort(n) {
    const all = [];
    window.UNIT.sorts.forEach((g, gi) => g.items.forEach((it, ii) => all.push({ g, it, uid: 's' + gi + '-' + ii })));
    return shuffle(all).slice(0, n).map(({ g, it, uid }) => {
      const q = unitChoice(g.a + ' or ' + g.b, 'Which term does this describe?', it.s, [it.k === 'a' ? g.a : g.b, it.k === 'a' ? g.b : g.a], it.why, uid);
      q.two = true; q.keys = ['1', '2']; q.choices = [{ label: g.a, correct: it.k === 'a' }, { label: g.b, correct: it.k === 'b' }];
      q.correctLabel = it.k === 'a' ? g.a : g.b;
      return q;
    });
  }

  function buildUnitQuestions(count) {
    const bank = shuffle(window.UNIT.questions);
    // keep a mix: at most a third true/false
    const tf = bank.filter((x) => x.tf), mc = bank.filter((x) => !x.tf);
    const picked = shuffle(mc.slice(0, Math.max(0, count - Math.min(tf.length, Math.round(count / 3)))).concat(tf.slice(0, Math.round(count / 3))));
    return picked.slice(0, count).map((u) => {
      const base = { uid: 'q' + window.UNIT.questions.indexOf(u), kind: 'unit', unit: true, termId: 'unit:' + u.topic, topic: u.topic };
      if (u.tf) {
        return Object.assign(base, {
          type: 'choice', two: true, keys: ['t', 'f'], eyebrow: 'True or false?', body: u.q, quote: true,
          choices: [{ label: 'True', correct: u.c[0] === true }, { label: 'False', correct: u.c[0] === false }],
          correctLabel: u.c[0] ? 'True' : 'False', answer: u.why, isTF: true
        });
      }
      return Object.assign(base, {
        type: 'choice', eyebrow: u.topic, body: u.q, quote: true,
        choices: shuffle(u.c.map((label, i) => ({ label, correct: i === 0 }))),
        correctLabel: u.c[0], answer: u.why
      });
    });
  }

  function build(kind, term, ctx) {
    const base = { kind, termId: term.id };
    if (kind === 'mcDef' || kind === 'mcTerm') {
      const opts = shuffle([term].concat(distractors(term, 3)));
      const def = kind === 'mcDef';
      const lab = (t) => t.def;
      return Object.assign(base, {
        type: 'choice',
        eyebrow: def ? 'What does this term mean?' : 'Which term matches this definition?',
        title: def ? term.term : null,
        say: def ? term.say : null,
        body: def ? null : term.def,
        quote: !def,
        choices: opts.map((t) => ({ label: def ? lab(t) : t.term, correct: t.id === term.id })),
        correctLabel: def ? lab(term) : term.term,
        answer: def ? term.term + ' means: ' + term.def : null
      });
    }
    if (kind === 'apply') {
      const text = term.scenarios[rotating(ctx.scen, term.id, term.scenarios.length)];
      const opts = shuffle([term].concat(distractors(term, 3)));
      return Object.assign(base, {
        type: 'choice',
        eyebrow: 'Which term does this situation describe?',
        body: text,
        quote: true,
        choices: opts.map((t) => ({ label: t.term, correct: t.id === term.id })),
        correctLabel: term.term,
        answer: null
      });
    }
    if (kind === 'tf') {
      let statement, truth, why;
      if (Math.random() < 0.5) {
        const f = term.facts[rotating(ctx.facts, term.id, term.facts.length)];
        statement = f.s; truth = f.t; why = f.why;
      } else if (Math.random() < 0.5) {
        statement = '“' + term.term + '” means: ' + term.def;
        truth = true;
        why = 'Yes. ' + term.term + ' means: ' + term.def;
      } else {
        const other = distractors(term, 1)[0];
        statement = '“' + term.term + '” means: ' + other.def;
        truth = false;
        why = 'No. That definition belongs to ' + other.term + '. ' + term.term + ' means: ' + term.def;
      }
      return Object.assign(base, {
        type: 'choice', two: true, keys: ['t', 'f'],
        eyebrow: 'True or false?',
        body: statement,
        quote: true,
        choices: [{ label: 'True', correct: truth }, { label: 'False', correct: !truth }],
        correctLabel: truth ? 'True' : 'False',
        answer: why, isTF: true
      });
    }
    if (kind === 'type') {
      const hint = term.term.split(' ').map((w) => w[0].toUpperCase() + (w.length > 1 ? ' ' + new Array(w.length).join('_').split('').join(' ') : '')).join('      ');
      return Object.assign(base, {
        type: 'text',
        eyebrow: 'Type the term that matches this definition',
        body: term.def, quote: true, hint,
        correctLabel: term.term, answer: null
      });
    }
    if (kind === 'scramble') {
      const answerLetters = term.term.toUpperCase().replace(/[^A-Z]/g, '');
      let letters = shuffle(answerLetters.split(''));
      for (let tries = 0; tries < 25 && letters.join('') === answerLetters; tries++) letters = shuffle(letters);
      return Object.assign(base, {
        type: 'build',
        eyebrow: 'Unscramble the term that matches this definition',
        body: term.def, quote: true,
        letters, answerLetters,
        words: term.term.split(' ').map((w) => w.replace(/[^A-Za-z]/g, '').length),
        hint: 'Starts with ' + term.term.split(' ').map((w) => w[0].toUpperCase()).join(' and '),
        correctLabel: term.term, answer: null
      });
    }
    throw new Error('Unknown question kind: ' + kind);
  }

  function buildQuestions(termIds, perTerm, kindFor) {
    const ctx = { scen: {}, facts: {}, lastKind: {} };
    const qs = [];
    let prev = null;
    for (let r = 0; r < perTerm; r++) {
      const order = shuffle(termIds);
      if (prev && order.length > 1 && order[0] === prev) order.push(order.shift());
      order.forEach((id) => {
        const kind = kindFor(id, ctx);
        ctx.lastKind[id] = kind;
        qs.push(build(kind, BY_ID[id], ctx));
      });
      prev = order[order.length - 1];
    }
    return qs;
  }

  /* Practice test: two rounds, every term twice, five question types mixed. */
  function buildTest() {
    const ids = TERMS.map((t) => t.id);
    const pattern = ['mcDef', 'mcTerm', 'apply', 'apply', 'tf', 'tf', 'type', 'type', 'mcDef', 'mcTerm'];
    const ctx = { scen: {}, facts: {}, lastKind: {} };
    const seen = new Set();
    const qs = [];
    for (let round = 0; round < 2; round++) {
      const kinds0 = ids.map((_, i) => pattern[i % pattern.length]);
      let order, kinds;
      for (let tries = 0; tries < 60; tries++) {
        order = shuffle(ids);
        kinds = shuffle(kinds0);
        if (!order.some((id, i) => seen.has(id + ':' + kinds[i]))) break;
      }
      const round_qs = order.map((id, i) => { seen.add(id + ':' + kinds[i]); return build(kinds[i], BY_ID[id], ctx); });
      qs.push(...shuffle(round_qs));
    }
    return qs.concat(buildUnitQuestions(10));
  }

  /* ---------- renderers ---------- */
  function renderChoice(q, ctl) {
    let selected = -1, locked = false;
    const btns = q.choices.map((c, i) =>
      h('button', { class: 'choice', type: 'button', onClick: () => choose(i) },
        h('span', { class: 'key', 'aria-hidden': 'true' }, (q.keys ? q.keys[i] : String(i + 1)).toUpperCase()),
        h('span', { class: 'txt' }, c.label),
        h('span', { class: 'mark' })));
    const nextBtn = ctl.immediate ? null : h('button', { class: 'btn primary', type: 'button', disabled: true, onClick: () => {
      if (selected < 0) return;
      ctl.commit({ correct: q.choices[selected].correct, given: q.choices[selected].label });
    } }, ctl.isLast ? 'Finish' : 'Next', icon('right'));

    function reveal(i) {
      btns.forEach((b, j) => {
        b.disabled = true;
        const mark = b.querySelector('.mark');
        if (q.choices[j].correct) {
          b.classList.add('correct');
          mark.append(icon('check'), h('span', { class: 'sr-only' }, ' Correct answer'));
        } else if (j === i) {
          b.classList.add('wrong');
          mark.append(icon('x'), h('span', { class: 'sr-only' }, ' Your answer, incorrect'));
        }
      });
    }
    function choose(i) {
      if (locked) return;
      if (ctl.immediate) {
        locked = true;
        reveal(i);
        ctl.commit({ correct: q.choices[i].correct, given: q.choices[i].label });
      } else {
        selected = i;
        btns.forEach((b, j) => { b.classList.toggle('selected', j === i); b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
        nextBtn.disabled = false;
      }
    }
    const node = h('div', null,
      h('div', { class: 'choices' + (q.two ? ' two' : ''), role: 'group', 'aria-label': 'Answer choices' }, btns),
      nextBtn ? h('div', { class: 'next-row' }, nextBtn) : null);
    return {
      node,
      onKey(e) {
        const k = e.key.toLowerCase();
        let i = -1;
        if (/^[1-9]$/.test(k)) i = Number(k) - 1;
        else if (q.keys) i = q.keys.indexOf(k);
        if (i >= 0 && i < btns.length) { e.preventDefault(); choose(i); }
      }
    };
  }

  function renderText(q, ctl) {
    const term = BY_ID[q.termId];
    let locked = false, hinted = false;
    const input = h('input', { type: 'text', id: 'answer-input', 'aria-label': 'Your answer', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', placeholder: 'Type the term…' });
    const submit = h('button', { class: 'btn primary', type: 'submit' }, ctl.immediate ? 'Check' : ctl.isLast ? 'Finish' : 'Next');
    const form = h('form', { class: 'typebox', onSubmit: (e) => { e.preventDefault(); go(); } }, input, submit);
    const pat = h('p', { class: 'pattern', 'aria-live': 'polite' });
    const hintBtn = h('button', { class: 'btn small', type: 'button', onClick: () => {
      hinted = true;
      pat.textContent = q.hint;
      hintBtn.disabled = true;
      input.focus();
    } }, icon('apply'), 'Show a hint');
    function go() {
      if (locked) return;
      const v = input.value.trim();
      if (!v) { App.announce('Type an answer first.'); input.focus(); return; }
      const j = judge(v, term);
      locked = true;
      input.disabled = true; submit.disabled = true; hintBtn.disabled = true;
      const ok = j !== 'wrong';
      if (ctl.immediate) form.classList.add(ok ? 'good' : 'bad');
      ctl.commit({ correct: ok, given: v, hinted, close: j === 'close' });
    }
    return {
      node: h('div', null, form, h('div', { class: 'hint-row' }, hintBtn), pat),
      focus: () => input.focus()
    };
  }

  function renderBuild(q, ctl) {
    const letters = q.letters, total = letters.length;
    const slots = new Array(total).fill(-1);
    const used = new Array(total).fill(false);
    let locked = false, hinted = false;

    const slotEls = [];
    const slotsWrap = h('div', { class: 'slots', role: 'group', 'aria-label': 'Your answer' });
    let k = 0;
    q.words.forEach((len) => {
      const w = h('div', { class: 'word' });
      for (let j = 0; j < len; j++) {
        const idx = k++;
        const s = h('button', { class: 'slot', type: 'button', onClick: () => removeAt(idx) });
        slotEls.push(s);
        w.append(s);
      }
      slotsWrap.append(w);
    });
    const tileEls = letters.map((ch, i) => h('button', { class: 'tile-btn', type: 'button', onClick: () => place(i) }, ch));
    const tilesWrap = h('div', { class: 'tiles', role: 'group', 'aria-label': 'Available letters' }, tileEls);
    const checkBtn = h('button', { class: 'btn primary', type: 'button', disabled: true, onClick: () => submit() }, ctl.immediate ? 'Check' : ctl.isLast ? 'Finish' : 'Next');
    const clearBtn = h('button', { class: 'btn', type: 'button', onClick: () => clearAll() }, icon('refresh'), 'Clear');
    const hintBtn = h('button', { class: 'btn small', type: 'button', onClick: () => { hinted = true; hintEl.textContent = q.hint; hintBtn.disabled = true; } }, icon('apply'), 'Show a hint');
    const hintEl = h('p', { class: 'pattern', 'aria-live': 'polite' });

    function paint() {
      slotEls.forEach((s, idx) => {
        const t = slots[idx];
        s.textContent = t >= 0 ? letters[t] : '';
        s.classList.toggle('filled', t >= 0);
        s.disabled = locked;
        s.setAttribute('aria-label', 'Letter ' + (idx + 1) + ', ' + (t >= 0 ? letters[t] + '. Press to remove' : 'empty'));
      });
      tileEls.forEach((b, i) => { b.disabled = used[i] || locked; });
      checkBtn.disabled = locked || slots.some((t) => t < 0);
      clearBtn.disabled = locked;
    }
    function place(i) {
      if (locked || used[i]) return;
      const idx = slots.indexOf(-1);
      if (idx < 0) return;
      slots[idx] = i; used[i] = true; paint();
    }
    function removeAt(idx) {
      if (locked) return;
      const t = slots[idx];
      if (t < 0) return;
      slots[idx] = -1; used[t] = false; paint();
    }
    function backspace() {
      for (let idx = total - 1; idx >= 0; idx--) if (slots[idx] >= 0) { removeAt(idx); return; }
    }
    function clearAll() {
      if (locked) return;
      slots.fill(-1); used.fill(false); paint();
    }
    function submit() {
      if (locked || slots.some((t) => t < 0)) return;
      locked = true;
      const guess = slots.map((t) => letters[t]).join('');
      const ok = guess === q.answerLetters;
      slotEls.forEach((s) => s.classList.add(ok ? 'correct' : 'wrong'));
      paint();
      ctl.commit({ correct: ok, given: guess, hinted });
    }
    paint();
    return {
      node: h('div', null, slotsWrap, tilesWrap,
        h('div', { class: 'hint-row' }, checkBtn, clearBtn, hintBtn), hintEl),
      onKey(e) {
        if (locked) return;
        if (e.key === 'Backspace') { e.preventDefault(); backspace(); return; }
        if (e.key === 'Enter') {
          // preventDefault matters: submit() moves focus to "Next", which this same keypress would otherwise activate.
          if (!checkBtn.disabled && !App.isInteractive(document.activeElement)) { e.preventDefault(); submit(); }
          return;
        }
        if (/^[a-z]$/i.test(e.key)) {
          const ch = e.key.toUpperCase();
          const i = letters.findIndex((c, n) => c === ch && !used[n]);
          if (i >= 0) { e.preventDefault(); place(i); }
        }
      }
    };
  }

  /* ---------- session runner ---------- */
  function runSession(root, cfg) {
    const qs = cfg.questions;
    let i = 0, right = 0;
    const results = [];
    const xpStart = App.store().xp;
    const countEl = h('span', { class: 'count' });
    const scoreEl = h('span', { class: 'count', 'aria-hidden': cfg.immediate ? null : 'true' });
    const barFill = h('i');
    const head = h('div', { class: 'sess-head' }, countEl, h('div', { class: 'bar', role: 'progressbar', 'aria-label': 'Progress', 'aria-valuemin': '0', 'aria-valuemax': String(qs.length) }, barFill), cfg.immediate ? scoreEl : null);
    const stage = h('div');
    root.replaceChildren(
      h('a', { class: 'crumb', href: '#/' }, icon('left'), 'All activities'),
      h('h1', { class: 'sr-only' }, cfg.title),
      head, stage);

    function show() {
      const q = qs[i];
      const isLast = i === qs.length - 1;
      countEl.textContent = 'Question ' + (i + 1) + ' of ' + qs.length;
      barFill.style.width = (i / qs.length * 100) + '%';
      head.querySelector('.bar').setAttribute('aria-valuenow', String(i));
      scoreEl.textContent = '✓ ' + right;
      const ctl = { immediate: cfg.immediate, isLast, commit };
      const view = q.type === 'choice' ? renderChoice(q, ctl) : q.type === 'text' ? renderText(q, ctl) : renderBuild(q, ctl);
      const card = h('section', { class: 'card q-card', role: 'group', 'aria-label': 'Question ' + (i + 1) + ' of ' + qs.length, tabindex: '-1' },
        h('p', { class: 'q-eyebrow' }, q.eyebrow),
        q.title ? h('h2', { class: 'q-title' }, q.title) : null,
        q.say ? h('p', { class: 'q-say' }, q.say) : null,
        q.body ? h('p', { class: 'q-body' + (q.quote ? ' quote' : '') }, q.body) : null,
        view.node);
      stage.replaceChildren(card);
      App.keyHandler = view.onKey || null;
      if (view.focus) view.focus(); else card.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    }

    function commit(res) {
      const q = qs[i];
      App.recordAnswer(q.termId, res.correct, { xp: res.hinted ? 5 : 10 });
      if (res.correct && q.uid) App.markUnit(q.uid);
      results.push(Object.assign({ q }, res));
      if (res.correct) right++;
      scoreEl.textContent = '✓ ' + right;
      if (cfg.immediate) feedback(q, res); else advance();
    }

    function feedback(q, res) {
      const term = termFor(q);
      let detail;
      if (q.unit) detail = h('p', null, q.answer);
      else if (q.isTF) detail = h('p', null, q.answer);
      else if (res.close) detail = h('p', null, 'Spelling: ', h('b', null, term.term), '. ', term.def);
      else if (res.correct) detail = h('p', null, h('b', null, term.term), ': ', term.def);
      else detail = h('p', null, 'The answer is ', h('b', null, term.term), ': ', term.def);
      const title = res.correct ? (res.close ? 'Correct, just check the spelling' : 'Correct!') : 'Not quite';
      const next = h('button', { class: 'btn primary', type: 'button', onClick: advance }, i === qs.length - 1 ? 'See results' : 'Next', icon('right'));
      const fb = h('div', { class: 'feedback ' + (res.correct ? 'good' : 'bad'), role: 'status' },
        h('p', { class: 'fb-title' }, icon(res.correct ? 'check' : 'x'), title),
        detail,
        !res.correct && term.contrast ? h('p', { class: 'dont' }, h('b', null, 'Don’t mix it up: '), term.contrast) : null);
      stage.querySelector('.q-card').append(fb, h('div', { class: 'next-row' }, next));
      App.keyHandler = null;
      next.focus();
      next.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    function advance() {
      i++;
      if (i >= qs.length) {
        App.keyHandler = null;
        barFill.style.width = '100%';
        cfg.onFinish(results, App.store().xp - xpStart);
      } else show();
    }

    show();
  }

  /* ---------- results ---------- */
  function trim(s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  function reviewItem(r) {
    const q = r.q, term = termFor(q);
    const promptText = q.body || q.title || term.term;
    return h('div', { class: 'rev-item ' + (r.correct ? 'ok' : 'no') },
      h('div', { class: 't' }, icon(r.correct ? 'check' : 'x'), h('span', null, term.term)),
      h('div', null, trim(promptText, 150)),
      r.correct ? null : h('div', { class: 'yours' }, 'You answered: ', trim(String(r.given), 120)),
      h('div', { class: 'yours' }, 'Correct: ', q.isTF ? q.correctLabel + '. ' + q.answer : q.correctLabel));
  }

  function ring(pct) {
    const r = 52, c = 2 * Math.PI * r;
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 120 120');
    svg.setAttribute('aria-hidden', 'true');
    const track = document.createElementNS(svgNS, 'circle');
    track.setAttribute('class', 'track'); track.setAttribute('cx', 60); track.setAttribute('cy', 60); track.setAttribute('r', r);
    const val = document.createElementNS(svgNS, 'circle');
    val.setAttribute('class', 'val'); val.setAttribute('cx', 60); val.setAttribute('cy', 60); val.setAttribute('r', r);
    val.style.strokeDasharray = c;
    val.style.strokeDashoffset = c;
    svg.append(track, val);
    requestAnimationFrame(() => requestAnimationFrame(() => { val.style.strokeDashoffset = c * (1 - pct / 100); }));
    return h('div', { class: 'ring' }, svg, h('div', { class: 'num' }, pct + '%'));
  }

  function message(pct) {
    if (pct === 100) return 'Perfect score. You really know these terms.';
    if (pct >= 80) return 'Strong work. A little more review and you will own these.';
    if (pct >= 60) return 'Getting there. Look over the ones you missed below.';
    return 'Keep going. Try the flashcards, then come back for another round.';
  }

  function showResults(root, o) {
    App.markDone((location.hash.replace(/^#\//, '').split('?')[0]) || '');
    const total = o.results.length;
    const right = o.results.filter((r) => r.correct).length;
    const pct = Math.round((right / total) * 100);
    const missedTerms = [...new Set(o.results.filter((r) => !r.correct && BY_ID[r.q.termId]).map((r) => r.q.termId))];
    const items = o.reviewAll ? o.results : o.results.filter((r) => !r.correct);
    const actions = [];
    if (missedTerms.length && o.retryMissed) actions.push(h('button', { class: 'btn primary', type: 'button', onClick: () => o.retryMissed(missedTerms) }, icon('refresh'), 'Practice the ' + missedTerms.length + (missedTerms.length === 1 ? ' term' : ' terms') + ' I missed'));
    actions.push(h('button', { class: 'btn' + (missedTerms.length && o.retryMissed ? '' : ' primary'), type: 'button', onClick: o.retry }, icon('refresh'), 'Try again'));
    actions.push(h('a', { class: 'btn', href: '#/flashcards' }, icon('cards'), 'Flashcards'));
    actions.push(h('a', { class: 'btn', href: '#/' }, icon('home'), 'All activities'));
    root.replaceChildren(
      h('a', { class: 'crumb', href: '#/' }, icon('left'), 'All activities'),
      h('section', { class: 'card results' },
        ring(pct),
        h('h1', null, right + ' of ' + total + ' correct'),
        h('p', { class: 'sub' }, message(pct)),
        h('p', { class: 'sub' }, o.xpGained > 0 ? '+' + o.xpGained + ' XP earned' : 'No XP this time. Keep at it!'),
        o.extra || null,
        h('div', { class: 'btn-row' }, actions),
        items.length ? h('div', { class: 'review' },
          h('h2', { style: 'font-size:1.2rem;margin-bottom:10px' }, o.reviewAll ? 'Review every question' : 'Review what you missed'),
          items.map(reviewItem)) : null));
    App.announce('Finished. ' + right + ' of ' + total + ' correct.');
    window.scrollTo({ top: 0 });
    const hd = root.querySelector('h1'); hd.setAttribute('tabindex', '-1'); hd.focus({ preventScroll: true });
  }

  /* ---------- start screen with options ---------- */
  function startScreen(root, cfg) {
    const prefs = App.store().prefs;
    const radios = {};
    const groups = cfg.groups.map((g) => {
      const saved = prefs['opt:' + cfg.id + ':' + g.key];
      const forced = cfg.force && cfg.force[g.key];
      let val = forced || (g.choices.some((c) => c.v === saved && !c.disabled) ? saved : g.default);
      if (g.choices.find((c) => c.v === val).disabled) val = g.choices.find((c) => !c.disabled).v;
      radios[g.key] = val;
      return h('fieldset', { class: 'opt' },
        h('legend', null, g.label),
        h('div', { class: 'seg' }, g.choices.map((c) =>
          h('label', null,
            h('input', { type: 'radio', name: cfg.id + '-' + g.key, value: c.v, checked: c.v === val, disabled: c.disabled, onChange: () => { radios[g.key] = c.v; } }),
            h('span', null, c.label)))),
        g.hint ? h('p', { class: 'hint' }, g.hint) : null);
    });
    root.replaceChildren(
      h('a', { class: 'crumb', href: '#/' }, icon('left'), 'All activities'),
      h('h1', { class: 'page-title' }, cfg.title),
      h('p', { class: 'lede' }, cfg.blurb),
      h('div', { class: 'panel card' },
        groups,
        cfg.note ? h('p', { class: 'hint', style: 'margin-top:14px' }, cfg.note) : null,
        h('div', { class: 'btn-row', style: 'margin-top:26px' },
          h('button', { class: 'btn primary', type: 'button', id: 'start-btn', onClick: () => {
            Object.keys(radios).forEach((k) => { prefs['opt:' + cfg.id + ':' + k] = radios[k]; });
            App.save();
            cfg.onStart(Object.assign({}, radios));
          } }, cfg.cta || 'Start', icon('right')))));
  }

  App.Engine = { buildCause, buildCloze, buildSort, buildUnitQuestions, buildQuestions, buildTest, runSession, showResults, startScreen, judge };
})();
