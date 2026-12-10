/* views.js — home, flashcards, match-up, study sheet, activity wiring, boot */
(function () {
  'use strict';
  const { h, icon, shuffle, pick, TERMS, BY_ID, Engine } = App;
  const ALL_IDS = TERMS.map((t) => t.id);
  const crumb = () => h('a', { class: 'crumb', href: '#/' }, icon('left'), 'All activities');
  const PDF_PACKET = 'printables/Imperialism-Study-Packet.pdf';
  const PDF_REVIEW = 'printables/Imperialism-Review-Packet.pdf';
  const pdfLink = (href, label, cls, ico) =>
    h('a', { class: 'btn' + (cls ? ' ' + cls : ''), href, target: '_blank', rel: 'noopener' }, icon(ico || 'print'), label, h('span', { class: 'sr-only' }, ' (PDF, opens in a new tab)'));

  const fmtClock = (ms) => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const fmtPrecise = (ms) => { const s = ms / 1000; return Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0'); };

  const ACTIVITIES = [
    { id: 'flashcards', title: 'Flashcards', icon: 'cards', blurb: 'Flip through every term, hear it read aloud, and sort what you know from what you don’t.' },
    { id: 'match', title: 'Match-Up', icon: 'match', blurb: 'Race the clock to pair each term with its definition.' },
    { id: 'quiz', title: 'Multiple Choice', icon: 'quiz', blurb: 'Pick the right definition for a term, or the right term for a definition.' },
    { id: 'apply', title: 'Apply It', icon: 'apply', blurb: 'Read a real situation from history and name the term it shows.' },
    { id: 'type', title: 'Type It', icon: 'type', blurb: 'Read a definition and recall the term from memory.' },
    { id: 'truefalse', title: 'True or False', icon: 'tf', blurb: 'Spot the statements that get a term right, and the ones that don’t.' },
    { id: 'scramble', title: 'Unscramble', icon: 'scramble', blurb: 'Rebuild each term from jumbled letters, with the definition as your clue.' },
    { id: 'test', title: 'Practice Test', icon: 'test', blurb: 'A mixed 30-question check (vocabulary plus unit facts) with a full review of every answer at the end.' },
    { id: 'unit', title: 'Unit Review', icon: 'glossary', blurb: 'The teacher’s study guide: reasons for imperialism, the Spanish-American War, Latin America, and the essay prep. Printable.' },
    { id: 'unitquiz', title: 'Unit Quiz', icon: 'quiz', blurb: 'Questions on the unit facts (Alaska, the Maine, the Panama Canal and more), not just the vocabulary.' },
    { id: 'timeline', title: 'Timeline Order', icon: 'cards', blurb: 'Put four events from the study guide in order using the dates it gives.' },
    { id: 'cause', title: 'Cause and Effect', icon: 'apply', blurb: 'Connect events from the guide to what happened because of them: the Maine, the war, the Roosevelt Corollary, the canal.' },
    { id: 'compare', title: 'Look-Alikes', icon: 'tf', blurb: 'Decide which of two easily confused terms each statement describes, like Monroe Doctrine vs. Roosevelt Corollary.' },
    { id: 'cloze', title: 'Fill the Gap', icon: 'type', blurb: 'Finish sentences from the study guide. The missing words are the ones that were bold.' },
    { id: 'essay', title: 'Essay Builder', icon: 'glossary', blurb: 'Plan and draft the essay for the test, with a checklist that shows which key terms and ideas you have used.' },
    { id: 'glossary', title: 'Study Sheet', icon: 'glossary', blurb: 'The ten terms with the class definitions and the guide’s notes. Printable.' }
  ];

  /* =========================== HOME =========================== */
  App.register('', (root) => {
    const st = App.store();
    const counts = { new: 0, learning: 0, getting: 0, mastered: 0 };
    TERMS.forEach((t) => counts[App.statusOf(t.id)]++);
    const total = TERMS.length;
    const answered = Object.values(st.terms).reduce((a, r) => a + r.right + r.wrong, 0);
    const U = window.UNIT;
    const unitTotal = U.questions.length + U.cause.length + U.cloze.length + U.sorts.reduce((a, g) => a + g.items.length, 0);
    const unitDone = Math.min(unitTotal, Object.keys(st.unit || {}).length);
    const actDone = ACTIVITIES.filter((a) => (st.done || {})[a.id]).length;
    const rightAll = Object.values(st.terms).reduce((a, r) => a + r.right, 0);

    let rec;
    if (counts.mastered === total) rec = { label: 'Take the practice test', href: '#/test', icon: 'test' };
    else if (counts.new >= 3) rec = { label: counts.new === total ? 'Start with flashcards' : 'Keep going with flashcards', href: '#/flashcards', icon: 'cards' };
    else rec = { label: 'Quiz the terms I haven’t mastered', href: '#/quiz?focus=weak', icon: 'quiz' };

    const seg = (key, cls) => h('span', { class: cls, style: 'width:' + (counts[key] / total * 100) + '%', title: App.STATUS_LABEL[key] + ': ' + counts[key] });
    const legendItem = (key) => h('li', null, h('i', { class: 'dot s-' + key }), App.STATUS_LABEL[key] + ' ', h('b', { style: 'color:var(--ink)' }, String(counts[key])));

    const badgeFor = (id) => {
      if (id === 'match' && st.best.match) return h('span', { class: 'badge good' }, 'Best ' + fmtClock(st.best.match));
      if (id === 'test' && st.best.test != null) return h('span', { class: 'badge' + (st.best.test === 100 ? ' good' : '') }, 'Best ' + st.best.test + '%');
      if ((st.done || {})[id]) return h('span', { class: 'badge good' }, 'Done');
      return null;
    };

    root.append(
      h('section', { class: 'hero' },
        h('div', { class: 'hero-text' },
          h('p', { class: 'eyebrow' }, 'U.S. History · Vocabulary'),
          h('h1', null, 'Imperialism Vocabulary'),
          h('p', { class: 'lede' }, 'Learn the key terms with flashcards, games and quizzes. Your progress is saved on this device.'),
          h('div', { class: 'btn-row' },
            h('a', { class: 'btn primary', href: rec.href }, icon(rec.icon), rec.label),
            h('a', { class: 'btn', href: '#/glossary' }, icon('glossary'), 'Study sheet'))),
        h('section', { class: 'card progress-card', 'aria-labelledby': 'prog-h' },
          h('h2', { id: 'prog-h' }, 'Your progress'),
          h('p', { class: 'big-num' }, String(counts.mastered), h('small', null, ' of ' + total + ' terms mastered')),
          h('div', { class: 'stackbar', role: 'img', 'aria-label': counts.mastered + ' mastered, ' + counts.getting + ' getting there, ' + counts.learning + ' learning, ' + counts.new + ' new' },
            seg('mastered', 's-mastered'), seg('getting', 's-getting'), seg('learning', 's-learning')),
          h('ul', { class: 'legend' }, ['mastered', 'getting', 'learning', 'new'].map(legendItem)),
          h('p', { class: 'big-num sub-num' }, String(unitDone), h('small', null, ' of ' + unitTotal + ' unit facts answered correctly')),
          h('div', { class: 'stackbar', role: 'img', 'aria-label': unitDone + ' of ' + unitTotal + ' unit facts answered correctly' },
            h('span', { class: 's-mastered', style: 'width:' + (unitDone / unitTotal * 100) + '%' })),
          h('p', { class: 'big-num sub-num' }, String(actDone), h('small', null, ' of ' + ACTIVITIES.length + ' activities finished')),
          h('div', { class: 'stackbar', role: 'img', 'aria-label': actDone + ' of ' + ACTIVITIES.length + ' activities finished' },
            h('span', { class: 's-getting', style: 'width:' + (actDone / ACTIVITIES.length * 100) + '%' })),
          h('div', { class: 'stats-row' },
            h('span', null, 'Answered ', h('b', null, String(answered))),
            h('span', null, 'Accuracy ', h('b', null, answered ? Math.round(rightAll / answered * 100) + '%' : '–'))))),
      h('h2', { class: 'section-title' }, 'Activities'),
      h('div', { class: 'acts' }, ACTIVITIES.map((a) =>
        h('a', { class: 'act' + ((st.done || {})[a.id] ? ' done' : ''), href: '#/' + a.id },
          h('span', { class: 'tile' }, icon(a.icon)),
          h('h3', null, a.title),
          h('p', null, a.blurb),
          badgeFor(a.id)))),
      h('section', { class: 'card print-card', 'aria-labelledby': 'packet-h' },
        h('div', null,
          h('h2', { id: 'packet-h' }, 'Study packet for the test'),
          h('p', null, 'The class definitions, the unit facts from the study guide, a timeline, an essay planner, and practice questions with an answer key. 10 pages. The review packet is 6 worksheets printed double-sided, with each answer key on the back.')),
        h('div', { class: 'btn-row' }, pdfLink(PDF_PACKET, 'Open study packet', 'primary'), pdfLink(PDF_REVIEW, 'Review packet (double-sided)'), h('a', { class: 'btn', href: '#/unit' }, icon('glossary'), 'Unit review'))),
      h('h2', { class: 'section-title' }, 'The terms'),
      h('div', { class: 'termgrid' }, TERMS.map((t) => {
        const s = App.statusOf(t.id);
        return h('a', { class: 'termlink', href: '#/glossary?t=' + t.id }, h('i', { class: 'dot s-' + s }), t.term, h('small', null, App.STATUS_LABEL[s]));
      })),
      h('footer', { class: 'foot' },
        h('span', null, 'Definitions follow your class vocabulary list.'),
        h('button', { class: 'linklike', type: 'button', onClick: () => {
          if (confirm('Reset all of your saved progress, XP and best scores on this device?')) { App.resetProgress(); App.route(); }
        } }, 'Reset my progress')));
  }, '');

  /* =========================== FLASHCARDS =========================== */
  App.register('flashcards', (root) => {
    const prefs = App.store().prefs;
    let dir = prefs.fcDir || 'term';
    let shuffleOn = prefs.fcShuffle !== false;
    let filter = 'all';
    let deck = [], idx = 0, flipped = false, marks = {};
    let cardEl = null;
    const stage = h('div');
    const weakCount = App.unmasteredIds().length;

    function faces(t) {
      const extras = [t.note ? h('div', { class: 'sub' }, h('b', null, 'From the guide'), t.note) : null];
      const termBlock = [h('p', { class: 'eyebrow' }, 'Term'), h('p', { class: 'big' }, t.term), h('p', { class: 'say' }, t.say)];
      const defBlock = [h('p', { class: 'eyebrow' }, 'Definition'), h('p', { class: 'defbig' }, t.def)];
      if (dir === 'term') {
        return {
          front: [...termBlock, h('p', { class: 'flip-hint' }, 'Tap the card to see the definition')],
          back: [h('p', { class: 'eyebrow' }, 'Definition'), h('p', { class: 'def' }, t.def), ...extras.filter(Boolean)]
        };
      }
      return {
        front: [...defBlock, h('p', { class: 'flip-hint' }, 'Tap the card to see the term')],
        back: [h('p', { class: 'eyebrow' }, 'Term'), h('p', { class: 'def', style: 'font-weight:700;font-size:1.7rem' }, t.term), h('p', { class: 'say', style: 'text-align:left;margin-top:-8px' }, t.say), ...extras.filter(Boolean)]
      };
    }

    function restart() {
      let ids = filter === 'weak' ? App.unmasteredIds() : ALL_IDS.slice();
      if (!ids.length) ids = ALL_IDS.slice();
      deck = shuffleOn ? shuffle(ids) : ids;
      idx = 0; flipped = false; marks = {};
      paint();
    }

    function setFlipped(v) {
      flipped = v;
      if (!cardEl) return;
      cardEl.classList.toggle('flipped', flipped);
      cardEl.querySelector('.front').setAttribute('aria-hidden', String(flipped));
      cardEl.querySelector('.back').setAttribute('aria-hidden', String(!flipped));
      const t = BY_ID[deck[idx]];
      cardEl.setAttribute('aria-label', 'Card ' + (idx + 1) + ' of ' + deck.length + '. Showing the ' + (flipped === (dir === 'term') ? 'definition' : 'term') + '. Press to flip.');
      App.announce(flipped ? (dir === 'term' ? t.def : t.term) : (dir === 'term' ? t.term : t.def));
    }
    const flip = () => setFlipped(!flipped);
    function go(n) { idx = Math.max(0, n); flipped = false; paint(); }
    function mark(known) {
      const id = deck[idx];
      marks[id] = known ? 'known' : 'learning';
      App.recordAnswer(id, known, { cap: 2, xp: 2 });
      App.announce(known ? 'Marked as known.' : 'Marked as still learning.');
      go(idx + 1);
    }

    function paint() {
      if (idx >= deck.length) return paintSummary();
      const t = BY_ID[deck[idx]];
      const f = faces(t);
      const known = Object.values(marks).filter((m) => m === 'known').length;
      const learning = Object.values(marks).filter((m) => m === 'learning').length;
      cardEl = h('div', { class: 'flip' + (flipped ? ' flipped' : ''), role: 'button', tabindex: '0', onClick: flip,
        'aria-label': 'Card ' + (idx + 1) + ' of ' + deck.length + '. Showing the ' + (dir === 'term' ? 'term' : 'definition') + '. Press to flip.' },
        h('div', { class: 'face front', 'aria-hidden': 'false' }, f.front),
        h('div', { class: 'face back', 'aria-hidden': 'true' }, f.back));
      stage.replaceChildren(
        h('div', { class: 'sess-head' },
          h('span', { class: 'count' }, 'Card ' + (idx + 1) + ' of ' + deck.length),
          h('div', { class: 'bar', role: 'progressbar', 'aria-label': 'Deck progress', 'aria-valuemin': '0', 'aria-valuemax': String(deck.length), 'aria-valuenow': String(idx) }, h('i', { style: 'width:' + (idx / deck.length * 100) + '%' })),
          h('span', { class: 'count', 'aria-label': known + ' known, ' + learning + ' still learning' }, '✓ ' + known + '  ✗ ' + learning)),
        h('div', { class: 'deck' }, cardEl),
        h('div', { class: 'fc-actions' },
          h('button', { class: 'btn bad', type: 'button', onClick: () => mark(false) }, icon('x'), 'Still learning'),
          h('button', { class: 'btn good', type: 'button', onClick: () => mark(true) }, icon('check'), 'Know it')),
        h('div', { class: 'fc-nav' },
          h('button', { class: 'btn small', type: 'button', disabled: idx === 0, onClick: () => go(idx - 1) }, icon('left'), 'Back'),
          h('span', { class: 'btn-row' },
            h('button', { class: 'btn small', type: 'button', onClick: flip }, icon('flip'), 'Flip'),
            App.canSpeak ? h('button', { class: 'btn small', type: 'button', onClick: () => App.speak(t.term + '. ' + t.def) }, icon('sound'), 'Listen') : null),
          h('button', { class: 'btn small', type: 'button', onClick: () => go(idx + 1) }, 'Skip', icon('right'))),
        h('p', { class: 'kbd-hint' }, h('kbd', null, 'Space'), ' flip · ', h('kbd', null, 'K'), ' know it · ', h('kbd', null, 'L'), ' still learning · ', h('kbd', null, '←'), ' ', h('kbd', null, '→'), ' move'));
    }

    function paintSummary() {
      cardEl = null;
      const known = deck.filter((id) => marks[id] === 'known');
      const again = deck.filter((id) => marks[id] !== 'known');
      App.markDone('flashcards');
      stage.replaceChildren(h('section', { class: 'card results' },
        h('h2', null, 'Deck complete'),
        h('p', { class: 'sub' }, 'You knew ' + known.length + ' of ' + deck.length + ' cards' + (again.length ? ', and ' + again.length + ' still need practice.' : '. Nice work!')),
        h('div', { class: 'btn-row' },
          again.length ? h('button', { class: 'btn primary', type: 'button', onClick: () => { deck = shuffleOn ? shuffle(again) : again; idx = 0; flipped = false; marks = {}; paint(); } }, icon('refresh'), 'Review the ' + again.length + ' I missed') : null,
          h('button', { class: 'btn' + (again.length ? '' : ' primary'), type: 'button', onClick: restart }, icon('refresh'), 'Start over'),
          h('a', { class: 'btn', href: '#/quiz?focus=weak' }, icon('quiz'), 'Quiz me'),
          h('a', { class: 'btn', href: '#/' }, icon('home'), 'All activities'))));
      App.announce('Deck complete. You knew ' + known.length + ' of ' + deck.length + ' cards.');
      App.keyHandler = null;
    }

    const radioGroup = (name, label, choices, current, onChange) =>
      h('fieldset', null, h('legend', { class: 'sr-only' }, label),
        h('div', { class: 'seg' }, choices.map((c) => h('label', null,
          h('input', { type: 'radio', name, value: c.v, checked: c.v === current, disabled: c.disabled, onChange: () => onChange(c.v) }),
          h('span', null, c.label)))));

    root.append(
      crumb(),
      h('h1', { class: 'page-title', style: 'margin-bottom:16px' }, 'Flashcards'),
      stage,
      h('section', { class: 'card opts-card', 'aria-labelledby': 'deck-opts' },
        h('h2', { id: 'deck-opts' }, 'Deck options'),
        h('div', { class: 'toolbar' },
          radioGroup('fc-dir', 'Which side shows first', [{ v: 'term', label: 'Term first' }, { v: 'def', label: 'Definition first' }], dir, (v) => { dir = v; prefs.fcDir = v; App.save(); restart(); }),
          radioGroup('fc-filter', 'Which cards', [{ v: 'all', label: 'All cards' }, { v: 'weak', label: 'Not mastered (' + weakCount + ')', disabled: weakCount === 0 }], filter, (v) => { filter = v; restart(); }),
          h('label', { class: 'tg' }, h('input', { type: 'checkbox', checked: shuffleOn, onChange: (e) => { shuffleOn = e.target.checked; prefs.fcShuffle = shuffleOn; App.save(); restart(); } }), 'Shuffle'))));

    App.keyHandler = (e) => {
      const t = e.target;
      if (t.tagName === 'INPUT' && t.type !== 'radio' && t.type !== 'checkbox') return;
      if (!cardEl) return;
      const k = e.key;
      if (k === 'ArrowRight') { e.preventDefault(); go(idx + 1); }
      else if (k === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
      else if (k === 'k' || k === 'K') mark(true);
      else if (k === 'l' || k === 'L') mark(false);
      else if ((k === ' ' || k === 'Enter') && (t === cardEl || !App.isInteractive(t))) { e.preventDefault(); flip(); }
    };
    restart();
  }, 'Flashcards');

  /* =========================== MATCH-UP =========================== */
  App.register('match', (root) => {
    const st = App.store();
    const best = st.best.match;

    function intro() {
      Engine.startScreen(root, {
        id: 'match', title: 'Match-Up', cta: 'Start the clock', groups: [],
        blurb: 'Tap a term, then tap its definition. There are two rounds of five pairs. Every wrong guess adds two seconds, so move fast but think first.',
        note: best ? 'Your best time: ' + fmtPrecise(best) : null,
        onStart: play
      });
    }

    function play() {
      const ids = shuffle(ALL_IDS);
      const half = Math.ceil(ids.length / 2);
      const rounds = [ids.slice(0, half), ids.slice(half)].filter((r) => r.length);
      let r = 0, penalty = 0, mistakes = 0;
      const slipped = new Set();
      const t0 = performance.now();
      const timeEl = h('span', { class: 'timer', 'aria-hidden': 'true' }, '0:00');
      const roundEl = h('span', { class: 'count' });
      const grid = h('div', { class: 'm-grid' });
      root.replaceChildren(crumb(), h('h1', { class: 'sr-only' }, 'Match-Up'),
        h('div', { class: 'm-head' }, roundEl, timeEl),
        grid,
        h('p', { class: 'hint' }, 'Tap a term, then its definition. Wrong guesses add 2 seconds.'));
      const timer = setInterval(() => { timeEl.textContent = fmtClock(performance.now() - t0 + penalty); }, 200);
      App.onLeave(() => clearInterval(timer));

      function renderRound() {
        const rid = rounds[r];
        let selL = null, selR = null, matched = 0, busy = false;
        const btnL = {}, btnR = {};
        const mk = (id, side) => {
          const t = BY_ID[id];
          const b = h('button', { class: 'mt ' + (side === 'L' ? 'term' : 'defn'), type: 'button', 'aria-pressed': 'false', onClick: () => select(side, id) },
            h('span', { style: 'flex:1' }, side === 'L' ? t.term : t.def), icon('check'));
          (side === 'L' ? btnL : btnR)[id] = b;
          return b;
        };
        roundEl.textContent = 'Round ' + (r + 1) + ' of ' + rounds.length;
        grid.replaceChildren(
          h('div', { class: 'm-col' }, h('h2', null, 'Terms'), shuffle(rid).map((id) => mk(id, 'L'))),
          h('div', { class: 'm-col' }, h('h2', null, 'Definitions'), shuffle(rid).map((id) => mk(id, 'R'))));

        function paint() {
          rid.forEach((id) => {
            btnL[id].setAttribute('aria-pressed', String(selL === id));
            btnR[id].setAttribute('aria-pressed', String(selR === id));
          });
        }
        function select(side, id) {
          if (busy) return;
          if (side === 'L') selL = selL === id ? null : id; else selR = selR === id ? null : id;
          paint();
          if (selL && selR) resolve();
        }
        function resolve() {
          const a = selL, b = selR;
          if (a === b) {
            [btnL[a], btnR[a]].forEach((x) => { x.classList.add('matched'); x.disabled = true; x.setAttribute('aria-pressed', 'false'); });
            selL = selR = null;
            if (!slipped.has(a)) App.recordAnswer(a, true);
            matched++;
            App.announce(BY_ID[a].term + ' matched.');
            if (matched === rid.length) {
              r++;
              if (r < rounds.length) setTimeout(renderRound, 700); else finish();
            }
          } else {
            busy = true;
            penalty += 2000; mistakes++;
            btnL[a].classList.add('wrong'); btnR[b].classList.add('wrong');
            if (!slipped.has(a)) { slipped.add(a); App.recordAnswer(a, false); }
            App.announce('Not a match. Two seconds added.');
            setTimeout(() => {
              btnL[a].classList.remove('wrong'); btnR[b].classList.remove('wrong');
              selL = selR = null; paint(); busy = false;
            }, 650);
          }
        }
      }

      function finish() {
        clearInterval(timer);
        const total = Math.round(performance.now() - t0 + penalty);
        const prev = st.best.match;
        const isBest = prev == null || total < prev;
        if (isBest) st.best.match = total;
        const bonus = Math.max(5, 30 - mistakes * 5);
        App.addXp(bonus);
        App.markDone('match');
        App.save();
        root.replaceChildren(crumb(),
          h('section', { class: 'card results' },
            h('p', { class: 'eyebrow' }, 'Match-Up complete'),
            h('h1', null, fmtPrecise(total)),
            h('p', { class: 'sub' }, mistakes === 0 ? 'No mistakes. Flawless.' : mistakes + (mistakes === 1 ? ' wrong guess' : ' wrong guesses') + ' (+' + mistakes * 2 + 's)'),
            h('p', { class: 'sub' }, isBest ? (prev == null ? 'First time on the board!' : 'New best time! Previous: ' + fmtPrecise(prev)) : 'Best: ' + fmtPrecise(prev)),
            h('p', { class: 'sub' }, '+' + bonus + ' XP bonus'),
            h('div', { class: 'btn-row' },
              h('button', { class: 'btn primary', type: 'button', onClick: play }, icon('refresh'), 'Play again'),
              h('a', { class: 'btn', href: '#/flashcards' }, icon('cards'), 'Flashcards'),
              h('a', { class: 'btn', href: '#/' }, icon('home'), 'All activities'))));
        App.announce('Match-Up complete in ' + fmtPrecise(total));
        const hd = root.querySelector('h1'); hd.setAttribute('tabindex', '-1'); hd.focus({ preventScroll: true });
      }
      renderRound();
    }
    intro();
  }, 'Match-Up');

  /* =========================== QUESTION ACTIVITIES =========================== */
  function questionActivity(id, cfg) {
    App.register(id, (root, params) => {
      const unmastered = App.unmasteredIds();
      const groups = [];
      if (cfg.direction) groups.push({ key: 'dir', label: 'Question style', default: 'mixed', choices: [
        { v: 'mixed', label: 'Mixed' }, { v: 'toDef', label: 'Term → definition' }, { v: 'toTerm', label: 'Definition → term' }] });
      groups.push({ key: 'len', label: 'Length', default: '1', choices: [
        { v: '1', label: 'One per term (' + TERMS.length + ')' }, { v: '2', label: 'Two per term (' + TERMS.length * 2 + ')' }] });
      groups.push({ key: 'focus', label: 'Which terms', default: 'all', choices: [
        { v: 'all', label: 'All terms' }, { v: 'weak', label: 'Not mastered (' + unmastered.length + ')', disabled: unmastered.length === 0 }],
        hint: 'Mastery grows as you answer correctly across activities.' });

      const kindFor = (opts) => cfg.kindFor(opts);
      function run(ids, perTerm, opts) {
        const questions = Engine.buildQuestions(ids, perTerm, kindFor(opts));
        Engine.runSession(root, {
          title: cfg.title, questions, immediate: true,
          onFinish: (results, xp) => Engine.showResults(root, {
            results, xpGained: xp,
            retry: () => run(opts.focus === 'weak' && App.unmasteredIds().length ? App.unmasteredIds() : ALL_IDS, perTerm, opts),
            retryMissed: (missed) => run(missed, 1, opts)
          })
        });
      }
      Engine.startScreen(root, {
        id, title: cfg.title, blurb: cfg.blurb, groups,
        force: params.get('focus') === 'weak' && unmastered.length ? { focus: 'weak' } : null,
        onStart: (opts) => run(opts.focus === 'weak' ? unmastered : ALL_IDS, Number(opts.len), opts)
      });
    }, cfg.title);
  }

  questionActivity('quiz', {
    title: 'Multiple Choice', direction: true,
    blurb: 'Choose the correct definition for a term, or the correct term for a definition. Look-alike terms show up as choices, so read closely.',
    kindFor: (o) => (id, ctx) => {
      if (o.dir === 'toDef') return 'mcDef';
      if (o.dir === 'toTerm') return 'mcTerm';
      const last = ctx.lastKind[id];
      if (last === 'mcDef') return 'mcTerm';
      if (last === 'mcTerm') return 'mcDef';
      return Math.random() < 0.5 ? 'mcDef' : 'mcTerm';
    }
  });
  questionActivity('apply', {
    title: 'Apply It',
    blurb: 'Each question describes a situation from history. Decide which vocabulary term it shows. This is how terms show up on real tests.',
    kindFor: () => () => 'apply'
  });
  questionActivity('type', {
    title: 'Type It',
    blurb: 'Read the definition, then type the term from memory. Small typos still count, and a hint is there if you get stuck.',
    kindFor: () => () => 'type'
  });
  questionActivity('truefalse', {
    title: 'True or False',
    blurb: 'Decide whether each statement is true. Some mix up definitions on purpose, so check that the term and meaning really belong together.',
    kindFor: () => () => 'tf'
  });
  questionActivity('scramble', {
    title: 'Unscramble',
    blurb: 'Tap the letters (or type them) to rebuild the term that matches the definition. The boxes show how many letters are in each word.',
    kindFor: () => () => 'scramble'
  });

  /* =========================== PRACTICE TEST =========================== */
  App.register('test', (root) => {
    const st = App.store();
    function begin() {
      Engine.runSession(root, {
        title: 'Practice Test', questions: Engine.buildTest(), immediate: false,
        onFinish: (results, xp) => {
          const right = results.filter((r) => r.correct).length;
          const pct = Math.round(right / results.length * 100);
          const prev = st.best.test;
          const isBest = prev == null || pct > prev;
          if (isBest) { st.best.test = pct; App.save(); }
          Engine.showResults(root, {
            results, xpGained: xp, reviewAll: true,
            extra: h('p', { class: 'sub' }, isBest ? (prev == null ? 'First score saved as your best.' : 'New personal best! Previous: ' + prev + '%') : 'Personal best: ' + prev + '%'),
            retry: begin,
            retryMissed: (missed) => {
              const kinds = ['mcDef', 'mcTerm', 'apply'];
              const questions = Engine.buildQuestions(missed, 2, () => pick(kinds));
              Engine.runSession(root, {
                title: 'Practice the terms I missed', questions, immediate: true,
                onFinish: (res, x) => Engine.showResults(root, { results: res, xpGained: x, retry: begin })
              });
            }
          });
        }
      });
    }
    Engine.startScreen(root, {
      id: 'test', title: 'Practice Test', cta: 'Begin test', groups: [],
      blurb: 'Thirty questions: twenty on the vocabulary (multiple choice, situations, true or false, typed answers) and ten on the unit facts. You will see the results after the last question, along with a review of every answer.',
      note: st.best.test != null ? 'Your best score: ' + st.best.test + '%' : null,
      onStart: begin
    });
  }, 'Practice Test');

  /* =========================== STUDY SHEET =========================== */
  App.register('glossary', (root, params) => {
    App.markDone('glossary');
    const list = h('div', { class: 'g-list' });
    const sub = (label, text, wide) => h('div', { class: 'sub' + (wide ? ' wide' : '') }, h('b', null, label), text);
    function item(t) {
      const s = App.statusOf(t.id);
      return h('article', { class: 'card g-item', id: 'term-' + t.id },
        h('header', null,
          h('h2', null, t.term),
          h('span', { class: 'say' }, t.say),
          App.canSpeak ? h('button', { class: 'icon-btn no-print', type: 'button', 'aria-label': 'Listen to ' + t.term, onClick: () => App.speak(t.term + '. ' + t.def) }, icon('sound')) : null,
          h('span', { class: 'st' }, h('i', { class: 'dot s-' + s }), App.STATUS_LABEL[s])),
        h('p', { class: 'g-def' }, t.def),
        t.note ? h('div', { class: 'g-grid' }, sub('From the guide', t.note, true)) : null);
    }
    function draw(q) {
      const needle = (q || '').trim().toLowerCase();
      const hits = TERMS.filter((t) => !needle || (t.term + ' ' + t.def + ' ' + (t.note || '')).toLowerCase().includes(needle));
      list.replaceChildren(...(hits.length ? hits.map(item) : [h('p', { class: 'card empty' }, 'No terms match “' + q + '”.')]));
      if (needle) App.announce(hits.length + (hits.length === 1 ? ' term found' : ' terms found'));
    }
    root.append(
      crumb(),
      h('h1', { class: 'page-title' }, 'Study Sheet'),
      h('p', { class: 'lede' }, 'Every term with the class definition and the extra notes from the teacher’s study guide.'),
      h('div', { class: 'g-tools' },
        h('input', { type: 'search', 'aria-label': 'Search terms', placeholder: 'Search terms and definitions…', onInput: (e) => draw(e.target.value) }),
        h('button', { class: 'btn', type: 'button', onClick: () => window.print() }, icon('print'), 'Print this sheet'),
        pdfLink(PDF_PACKET, 'Study packet (PDF)')),
      list);
    draw('');
    const target = params.get('t');
    if (target) {
      setTimeout(() => {
        const el = document.getElementById('term-' + target);
        if (!el) return;
        el.scrollIntoView({ block: 'center' });
        el.classList.add('flash');
        const hd = el.querySelector('h2'); hd.setAttribute('tabindex', '-1'); hd.focus({ preventScroll: true });
      }, 40);
    }
  }, 'Study Sheet');

  /* ---------- shared question-set activities ---------- */
  function setActivity(id, title, blurb, make, counts, cta) {
    App.register(id, (root) => {
      function run(n) {
        Engine.runSession(root, {
          title, questions: make(n), immediate: true,
          onFinish: (results, xp) => Engine.showResults(root, { results, xpGained: xp, retry: () => run(n) })
        });
      }
      Engine.startScreen(root, {
        id, title, blurb, cta: cta || 'Start',
        groups: [{ key: 'len', label: 'Length', default: String(counts[1]), choices: counts.map((c) => ({ v: String(c), label: c + ' questions' })) }],
        onStart: (o) => run(Number(o.len))
      });
    }, title);
  }
  setActivity('cause', 'Cause and Effect', 'Read what happened, then choose its cause, result or effect. This checks that you understand why events mattered, not just what they were.', (n) => Engine.buildCause(n), [3, 6]);
  setActivity('cloze', 'Fill the Gap', 'Each sentence comes from the study guide with the bold phrase removed. Choose the phrase that completes it. The bold phrases are the ones the teacher said will be on the test.', (n) => Engine.buildCloze(n), [6, 11]);
  setActivity('compare', 'Look-Alikes', 'Two terms that are easy to mix up, one statement at a time. Pick the term the statement describes. Press 1 or 2 on your keyboard to answer quickly.', (n) => Engine.buildSort(n), [8, 16]);

  /* =========================== TIMELINE ORDER =========================== */
  App.register('timeline', (root) => {
    const events = window.UNIT.timeline;
    let pool, chosen, checked;
    const out = h('div');
    function reset() { pool = shuffle(events.map((_, i) => i)); chosen = []; checked = false; draw(); }
    function draw() {
      const poolBtns = pool.map((i) => h('button', { class: 'choice', type: 'button', onClick: () => { chosen.push(i); pool = pool.filter((x) => x !== i); draw(); focusFirst(); } },
        h('span', { class: 'txt' }, events[i].e)));
      const rows = chosen.map((i, pos) => {
        const ok = checked && i === pos;
        return h('li', { class: checked ? (ok ? 'tl ok' : 'tl no') : 'tl' },
          h('span', { class: 'tl-n' }, String(pos + 1)),
          h('span', null, events[i].e, checked ? h('b', null, ' (' + events[i].y + ')') : null),
          checked ? h('span', { class: 'sr-only' }, ok ? ' Correct place' : ' Wrong place. This event belongs at number ' + (i + 1)) : null);
      });
      const right = chosen.filter((i, pos) => i === pos).length;
      out.replaceChildren(
        h('p', { class: 'lede' }, 'Tap the events in order, earliest first, using the dates from the study guide. Tap an event in your list to take it back out.'),
        h('div', { class: 'card panel' },
          h('h2', { style: 'font-size:1.1rem;margin-bottom:8px' }, 'Your order'),
          rows.length ? h('ol', { class: 'tl-list' }, rows.map((r, pos) => { if (!checked) { const undo = () => { pool.push(chosen[pos]); chosen.splice(pos, 1); draw(); }; r.setAttribute('tabindex', '0'); r.setAttribute('role', 'button'); r.setAttribute('aria-label', 'Remove: ' + events[chosen[pos]].e); r.addEventListener('click', undo); r.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); undo(); } }); } return r; })) : h('p', { class: 'hint' }, 'Nothing placed yet.'),
          checked ? h('div', { class: 'feedback ' + (right === events.length ? 'good' : 'bad'), role: 'status' },
            h('p', { class: 'fb-title' }, icon(right === events.length ? 'check' : 'x'), right + ' of ' + events.length + ' in the right place'),
            right === events.length ? h('p', null, 'Perfect order.') : h('p', null, 'Correct order: ' + events.map((e) => e.y + ': ' + e.e).join(' → '))) : null),
        !checked && pool.length ? h('div', { class: 'choices', role: 'group', 'aria-label': 'Events to place' }, poolBtns) : null,
        h('div', { class: 'btn-row', style: 'margin-top:18px' },
          !checked && !pool.length ? h('button', { class: 'btn primary', type: 'button', onClick: () => { checked = true; App.markDone('timeline'); const r = chosen.filter((i, p) => i === p).length; App.addXp(r * 5); draw(); App.announce(r + ' of ' + events.length + ' in the right place'); } }, icon('check'), 'Check my order') : null,
          h('button', { class: 'btn', type: 'button', onClick: reset }, icon('refresh'), checked ? 'Try again' : 'Start over')));
    }
    function focusFirst() { const b = out.querySelector('.choice'); if (b) b.focus({ preventScroll: true }); }
    root.append(crumb(), h('h1', { class: 'page-title' }, 'Timeline Order'), out);
    reset();
  }, 'Timeline Order');

  /* =========================== ESSAY BUILDER =========================== */
  App.register('essay', (root) => {
    const st = App.store();
    const key = 'essay-draft';
    const checks = [
      { id: 'imp', label: 'Defines or uses imperialism', re: /imperialis/i },
      { id: 'exp', label: 'Discusses expansionism', re: /expansion/i },
      { id: 'mon', label: 'Mentions the Monroe Doctrine', re: /monroe/i },
      { id: 'land', label: 'Gives an example of growth (Alaska, Hawaii, Samoa)', re: /alaska|hawaii|samoa/i },
      { id: 'war', label: 'Explains the Spanish-American War (Maine, Cuba, Philippines, Puerto Rico)', re: /spanish|maine|philippines|puerto rico|cuba/i },
      { id: 'latam', label: 'Covers Latin America (Roosevelt Corollary, Panama Canal, Mexico)', re: /roosevelt|panama|mexico|latin america/i },
      { id: 'ally', label: 'Discusses alliances', re: /alliance|allies|ally/i },
      { id: 'help', label: 'Says how alliances help OR hurt the U.S.', re: /\b(help|helps|helped|helping|benefit|hurt|hurts|harm|harmed|drag|dragged)\b/i },
      { id: 'power', label: 'Connects it all to becoming a world power', re: /world power|superpower|global power/i }
    ];
    const vocab = TERMS.map((t) => ({ t, re: new RegExp(t.term.replace(/ /g, '\\s+'), 'i') }));
    const area = h('textarea', { id: 'essay-text', rows: 14, 'aria-describedby': 'essay-count', placeholder: 'Start with your main idea: how did imperialism help the United States become a world power?', style: 'width:100%;font:inherit;line-height:1.55;padding:14px;border:1px solid var(--line);border-radius:14px;background:var(--surface);color:var(--ink)' });
    area.value = st.prefs[key] || '';
    const count = h('p', { id: 'essay-count', class: 'hint' });
    const list = h('ul', { class: 'ck-list' });
    const used = h('p', { class: 'sub' });
    function update() {
      const text = area.value;
      st.prefs[key] = text; App.save();
      const words = (text.trim().match(/\S+/g) || []).length;
      if (words >= 50) App.markDone('essay');
      count.textContent = words + (words === 1 ? ' word' : ' words') + '. Your draft is saved on this device.';
      list.replaceChildren(...checks.map((c) => { const ok = c.re.test(text); return h('li', { class: ok ? 'ck on' : 'ck' }, icon(ok ? 'check' : 'x'), h('span', null, c.label), h('span', { class: 'sr-only' }, ok ? ' (done)' : ' (not yet)')); }));
      const hit = vocab.filter((x) => x.re.test(text)).map((x) => x.t.term);
      used.textContent = hit.length ? 'Vocabulary used (' + hit.length + ' of ' + TERMS.length + '): ' + hit.join(', ') : 'No vocabulary words used yet. Try to work in at least five.';
    }
    area.addEventListener('input', update);
    root.append(
      crumb(),
      h('h1', { class: 'page-title' }, 'Essay Builder'),
      h('p', { class: 'lede' }, 'Be prepared to write about how the United States became a world power due to imperialism. Discuss expansionism and how America grew after the Monroe Doctrine, and how alliances with other countries can help or hurt the United States.'),
      h('div', { class: 'card panel' },
        h('h2', { style: 'font-size:1.1rem' }, 'What the guide says to include'),
        h('ul', { class: 'u-list' },
          h('li', null, 'How the United States became a world power due to imperialism.'),
          h('li', null, 'Expansionism, and how America grew after the Monroe Doctrine.'),
          h('li', null, 'Alliances with other countries, and how they help or hurt the United States.'),
          h('li', null, 'Your vocabulary words, used correctly.')),
        h('p', { class: 'hint' }, 'Sentence starters: “Imperialism helped the United States become a world power because…” • “After the Monroe Doctrine, the U.S. grew by…” • “An alliance can help the U.S. by… but it can also hurt because…”')),
      h('label', { for: 'essay-text', style: 'display:block;font-weight:700;margin:18px 0 8px' }, 'Your draft'),
      area, count,
      h('div', { class: 'card panel', style: 'margin-top:16px' },
        h('h2', { style: 'font-size:1.1rem;margin-bottom:8px' }, 'Did you cover it?'),
        list, used,
        h('p', { class: 'hint' }, 'This checklist only looks for key words. It cannot tell you whether your ideas are correct or well explained, so reread your draft against the Unit Review page.')),
      h('div', { class: 'btn-row no-print', style: 'margin-top:16px' },
        h('a', { class: 'btn', href: '#/unit' }, icon('glossary'), 'Unit Review'),
        h('button', { class: 'btn', type: 'button', onClick: () => { if (!area.value || confirm('Clear your draft?')) { area.value = ''; update(); area.focus(); } } }, icon('refresh'), 'Clear draft'),
        h('button', { class: 'btn', type: 'button', onClick: () => window.print() }, icon('print'), 'Print')));
    update();
  }, 'Essay Builder');

  /* =========================== UNIT REVIEW =========================== */
  const rich = (text) => text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? h('b', null, part) : part));
  const PACKET = 'printables/Imperialism-Study-Packet.pdf';

  App.register('unit', (root) => {
    const U = window.UNIT;
    App.markDone('unit');
    const sec = (s) => h('section', { class: 'card g-item', id: 'unit-' + s.id },
      h('header', null, h('h2', null, s.title)),
      s.intro ? h('p', null, s.intro) : null,
      s.bullets ? h('ul', { class: 'u-list' }, s.bullets.map((b) => h('li', null, rich(b)))) : null,
      (s.paras || []).map((p) => h('p', null, rich(p))));
    root.append(
      crumb(),
      h('h1', { class: 'page-title' }, 'Unit Review'),
      h('p', { class: 'lede' }, 'From the Imperialism Unit Exam Study Guide. Words in bold were bold on the teacher’s guide, so expect them on the test.'),
      h('div', { class: 'g-tools no-print' },
        h('a', { class: 'btn primary', href: PACKET, download: PACKET }, icon('print'), 'Download the study packet (PDF)'),
        h('a', { class: 'btn', href: '#/unitquiz' }, icon('quiz'), 'Take the unit quiz'),
        h('button', { class: 'btn', type: 'button', onClick: () => window.print() }, icon('print'), 'Print this page')),
      h('div', { class: 'g-list' },
        U.sections.map(sec),
        h('section', { class: 'card g-item', id: 'unit-essay' },
          h('header', null, h('h2', null, U.essay.title)),
          h('p', null, rich(U.essay.lead)),
          h('ul', { class: 'u-list' }, U.essay.points.map((b) => h('li', null, rich(b)))),
          h('p', null, h('b', null, U.essay.note)))),
      h('p', { class: 'sub no-print', style: 'margin-top:14px' }, 'Need the ten vocabulary words? ', h('a', { href: '#/glossary' }, 'Open the study sheet'), ' or ', h('a', { href: '#/flashcards' }, 'start flashcards'), '.'));
  }, 'Unit Review');

  App.register('unitquiz', (root) => {
    function run(n) {
      Engine.runSession(root, {
        title: 'Unit Quiz', questions: Engine.buildUnitQuestions(n), immediate: true,
        onFinish: (results, xp) => Engine.showResults(root, { results, xpGained: xp, reviewAll: false, retry: () => run(n) })
      });
    }
    Engine.startScreen(root, {
      id: 'unitquiz', title: 'Unit Quiz', cta: 'Start quiz',
      blurb: 'Questions on the facts from the study guide: reasons people supported imperialism, Alaska and Hawaii, the Spanish-American War, and Latin America. Instant feedback after every answer.',
      groups: [{ key: 'len', label: 'Length', default: '12', choices: [{ v: '8', label: 'Short (8)' }, { v: '12', label: 'Medium (12)' }, { v: String(window.UNIT.questions.length), label: 'Everything (' + window.UNIT.questions.length + ')' }] }],
      onStart: (o) => run(Number(o.len))
    });
  }, 'Unit Quiz');

  /* =========================== BOOT =========================== */
  App.initHeader();
  window.addEventListener('hashchange', App.route);
  App.route();
})();
