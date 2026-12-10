// Interrogation: setup, one question at a time, result.
import { state, LANG_NAMES, LANG_IT, entries, prog, record, bumpDay, todayCount, pickQuiz, counts, lists, getList, mistakes } from './store.js';
import { grade, SPECIAL } from './grade.js';
import { cloze, gradeAny, gradeItalian, synQuestion, verbQuestion } from './exercises.js';
import { $, esc, icon, app, extra, toast, speak, hasVoice, plural } from './ui.js';

// moves: whether the answer changes the memory box. Recognising a word (or its synonym) is easier
// than producing it, so those two only count for the daily goal.
const MODES = {
  dice: { name: 'Come si dice?', icon: 'say', moves: true, text: () => 'Dall’italiano alla traduzione.' },
  scrive: { name: 'Come si scrive?', icon: 'ear', moves: true, text: L => `Ascolti in ${LANG_IT[L]} e scrivi.` },
  frase: { name: 'Completa la frase', icon: 'pen', moves: true, text: () => 'Manca una parola nell’esempio.' },
  italiano: { name: 'Cosa vuol dire?', icon: 'back', moves: false, text: L => `${{ en: 'Dall’inglese', fr: 'Dal francese', es: 'Dallo spagnolo' }[L]} all’italiano.` },
  sinonimi: { name: 'Sinonimi e contrari', icon: 'sync', moves: false, text: () => 'Scrivi un sinonimo o il contrario.' },
  verbi: { name: 'Verbi', icon: 'list', moves: true, text: L => ({ en: 'Paradigmi dei verbi irregolari.', fr: 'Présent e participe passé.', es: 'Presente e pretérito indefinido.' }[L]) },
};

const quiz = { running: false, mode: 'dice', n: 10, topic: '', source: '', lang: '', items: [], i: 0, results: [], answered: false };

/** Opens the setup with a list ("l-…") or the mistakes ("errori") already chosen. */
export function presetQuiz(source) {
  Object.assign(quiz, { source, running: false, topic: '' });
  if (quiz.mode === 'verbi') quiz.mode = 'dice';
  location.hash = '#/interroga';
}
export function openQuiz() { if (!quiz.running) renderSetup(); }

function renderSetup() {
  const el = $('#v-quiz'), L = app.lang, c = counts(L);
  const topics = [...new Set(entries().filter(e => e[L]?.w).map(e => e.topic).filter(Boolean))].sort();
  if (quiz.source && quiz.source !== 'errori' && !getList(quiz.source)) quiz.source = '';
  el.innerHTML = `
    <h2 class="title">Interrogazione</h2>
    <p class="lead">${c.due ? `${plural(c.due, 'parola', 'parole')} di ${LANG_IT[L]} da ripassare oggi: partono per prime.` : `Nessun ripasso in scadenza: ti chiedo parole nuove di ${LANG_IT[L]}.`}</p>
    <div class="modes" role="group" aria-label="Tipo di interrogazione">
      ${Object.entries(MODES).map(([k, m]) => `<button class="mode" data-m="${k}" aria-pressed="${quiz.mode === k}">${icon(m.icon)}<b>${m.name}</b><span>${m.text(L)}</span></button>`).join('')}
    </div>
    <label class="field"><span>Quante domande</span><select id="qn">${[5, 10, 20, 30].map(n => `<option ${n === quiz.n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <div id="word-choice">
      <label class="field"><span>Parole da</span><select id="qs">
        <option value="">Tutto il vocabolario</option>
        <option value="errori" ${quiz.source === 'errori' ? 'selected' : ''}>I miei errori</option>
        ${lists().map(l => `<option value="${esc(l.id)}" ${quiz.source === l.id ? 'selected' : ''}>Lista: ${esc(l.name)}</option>`).join('')}
      </select></label>
      <label class="field" id="topic-field"><span>Argomento</span><select id="qt"><option value="">Tutti gli argomenti</option>${topics.map(t => `<option ${t === quiz.topic ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
    </div>
    <button class="btn primary block" id="start">Inizia</button>`;
  const sync = () => { $('#word-choice', el).hidden = quiz.mode === 'verbi'; $('#topic-field', el).hidden = !!$('#qs', el).value; };
  el.querySelectorAll('.mode').forEach(m => m.onclick = () => { quiz.mode = m.dataset.m; el.querySelectorAll('.mode').forEach(x => x.setAttribute('aria-pressed', String(x === m))); sync(); });
  $('#qs', el).onchange = sync;
  sync();
  $('#start', el).onclick = () => {
    quiz.n = +$('#qn', el).value; quiz.source = $('#qs', el).value; quiz.topic = quiz.source ? '' : $('#qt', el).value;
    if (quiz.mode === 'scrive' && !hasVoice(L)) toast(`Nessuna voce ${LANG_IT[L]} sul telefono: ti mostro anche la parola italiana.`, 4000);
    start(build(L), L);
  };
}

/* ── questions ───────────────────────────────────────────────── */
function question(e, L) {
  const d = e[L], base = { id: e.id, label: e.it };
  const how = `${e.topic ? esc(e.topic) + ' · ' : ''}scrivi in ${LANG_IT[L]}`;
  switch (quiz.mode) {
    case 'scrive':
      return { ...base, say: d.w, right: d.w, check: a => grade(L, d.w, a) };
    case 'frase': {
      const c = cloze(e, L);
      if (!c) return null;
      return {
        ...base, right: c.answer, check: a => grade(L, c.answer, a),
        html: `<p class="sentence" lang="${L}">${esc(c.before)}<span class="blank" aria-label="parola mancante"></span>${esc(c.after)}</p><p class="muted" style="margin:0">${esc(c.tr || '')}<br>La parola è: <b>${esc(e.it)}</b></p>`,
      };
    }
    case 'italiano': {
      const same = entries().filter(x => x[L]?.w === d.w).map(x => x.it);
      return { ...base, label: d.w, right: e.it, input: 'it', check: a => gradeItalian(same, a), html: `<p class="prompt" lang="${L}">${esc(d.w)}</p><p class="muted" style="margin:0">scrivi in italiano</p>` };
    }
    case 'sinonimi': {
      const q = synQuestion(e, L);
      if (!q) return null;
      const what = q.kind === 'a' ? 'il contrario' : 'un sinonimo';
      return { ...base, label: `${q.kind === 'a' ? '≠' : '≈'} ${d.w}`, right: q.accept.join(', '), check: a => gradeAny(L, q.accept, a), html: `<p class="prompt" lang="${L}">${esc(d.w)}</p><p class="muted" style="margin:0">scrivi ${what} · ${esc(e.it)}</p>` };
    }
    default:
      return { ...base, right: d.w, check: a => grade(L, d.w, a, d.s), html: `<p class="prompt">${esc(e.it)}</p><p class="muted" style="margin:0">${how}${/^(il|lo|la|i|gli|le|l')\b/i.test(e.it) ? ', con l’articolo' : ''}</p>` };
  }
}

function verbItem(v, L) {
  const q = verbQuestion(L, v);
  return {
    id: `v-${v.v}`, label: `${v.v} · ${q.tense}${q.person ? ' · ' + q.person : ''}`, right: q.show, check: a => gradeAny(L, q.accept, a),
    html: `<p class="prompt" lang="${L}">${esc(v.v)}</p><p class="muted" style="margin:0">${esc(v.it)}</p><p class="ask" lang="${L}">${esc(q.tense)}${q.person ? ` · <b>${esc(q.person)}</b>` : ''}</p>`,
  };
}

const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function build(L) {
  if (quiz.mode === 'verbi') {
    const rank = v => { const p = prog(`v-${v.v}`, L); return p.box === 0 ? 1 : p.due <= Date.now() ? 0 : 2 + p.box; };
    return shuffle([...extra.verbs[L]]).sort((a, b) => rank(a) - rank(b)).slice(0, quiz.n).map(v => verbItem(v, L));
  }
  const ids = quiz.source === 'errori' ? mistakes(L).map(m => m.entry.id) : quiz.source ? getList(quiz.source)?.ids || [] : null;
  const filter = quiz.mode === 'frase' ? e => !!cloze(e, L) : quiz.mode === 'sinonimi' ? e => !!synQuestion(e, L) : null;
  return pickQuiz(L, quiz.n, { topic: quiz.topic, ids, filter }).map(e => question(e, L)).filter(Boolean);
}

/* ── run ─────────────────────────────────────────────────────── */
function start(items, L) {
  if (!items.length) { toast('Nessuna parola disponibile per questa scelta.'); return; }
  Object.assign(quiz, { running: true, items, i: 0, results: [], lang: L });
  renderQuestion();
}

function renderQuestion() {
  const el = $('#v-quiz'), L = quiz.lang, q = quiz.items[quiz.i];
  quiz.answered = false;
  const keys = q.input === 'it' ? [] : SPECIAL[L];
  const bar = quiz.items.map((_, k) => { const r = quiz.results[k]; return `<i class="${r ? (r.status === 'ok' ? 'done' : r.status) : ''}"></i>`; }).join('');
  el.innerHTML = `
    <div class="q-top"><span>${LANG_NAMES[L]} · ${MODES[quiz.mode].name.replace('?', '')}</span><span>${quiz.i + 1} / ${quiz.items.length}</span></div>
    <div class="q-bar">${bar}</div>
    ${q.say
      ? `<p class="prompt" style="display:flex;align-items:center;gap:14px"><button class="icon-btn" id="replay" style="width:58px;height:58px" aria-label="Riascolta">${icon('sound')}</button><span style="font-size:1.25rem;font-weight:400">Ascolta e scrivi${hasVoice(L) ? '' : `: <b>${esc(q.label)}</b>`}</span></p>`
      : q.html}
    <form id="qf" autocomplete="off" style="margin-top:22px">
      <label class="sr" for="ans">La tua risposta</label>
      <input class="answer" id="ans" lang="${q.input || L}" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
      ${keys.length ? `<div class="keys" aria-label="Lettere accentate">${keys.map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}</div>` : ''}
      <div id="fb" aria-live="polite"></div>
      <button class="btn primary block" id="go" style="margin-top:16px">Controlla</button>
    </form>
    <button class="back" id="stop" style="margin-top:22px">Interrompi</button>`;
  const inp = $('#ans', el);
  inp.focus();
  if (q.say) { setTimeout(() => speak(q.say, L), 250); $('#replay', el).onclick = () => { speak(q.say, L); inp.focus(); }; }
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    const s = inp.selectionStart ?? inp.value.length, t = inp.selectionEnd ?? s;
    inp.value = inp.value.slice(0, s) + b.dataset.k + inp.value.slice(t); inp.focus(); inp.setSelectionRange(s + 1, s + 1);
  });
  $('#stop', el).onclick = () => { quiz.running = false; renderSetup(); };
  $('#qf', el).onsubmit = ev => {
    ev.preventDefault();
    if (quiz.answered) return next();
    const r = q.check(inp.value);
    quiz.results[quiz.i] = r;
    quiz.answered = true;
    if (MODES[quiz.mode].moves) record(q.id, L, r.status); else bumpDay();
    if (todayCount() === state.settings.goal) toast(`Obiettivo di oggi raggiunto: ${state.settings.goal} risposte.`);
    inp.readOnly = true;
    $('#fb', el).innerHTML = feedback(r, r.expected || q.right, inp.value, q.input || L);
    $('#go', el).textContent = quiz.i + 1 < quiz.items.length ? 'Avanti' : 'Vedi il risultato';
    $('#go', el).classList.add('next'); // ink, not the language colour: after grading, only the pens may be red or blue
    el.querySelectorAll('.keys button').forEach(b => b.disabled = true);
    $('.q-bar', el).children[quiz.i].className = r.status === 'ok' ? 'done' : r.status;
    $('#go', el).focus();
  };
}

function feedback(r, expected, answer, L) {
  if (r.status === 'ok') return `<div class="verdict ok"><b>Giusto</b>${r.note ? esc(r.note) : ''}</div>`;
  if (r.status === 'acc') {
    const shown = [...expected.normalize('NFC')].map((c, k) => r.marks.includes(k) ? `<span class="acc">${esc(c)}</span>` : esc(c)).join('');
    return `<p class="graded" lang="${L}">${shown}</p><div class="verdict acc"><b>Errore di accento</b>${esc(r.note)} Conta come sbagliata.</div>`;
  }
  return `<p class="graded" lang="${L}">${answer.trim() ? `<span class="bad">${esc(answer.trim())}</span>` : ''}</p><div class="verdict bad"><b>Sbagliato</b>${r.note && r.note !== 'Nessuna risposta.' ? esc(r.note) : 'La risposta giusta è:'}<span class="right" lang="${L}">${esc(expected)}</span></div>`;
}

function next() {
  if (quiz.i + 1 < quiz.items.length) { quiz.i++; renderQuestion(); return; }
  quiz.running = false;
  const el = $('#v-quiz'), L = quiz.lang, total = quiz.items.length;
  const ok = quiz.results.filter(r => r.status === 'ok').length;
  const acc = quiz.results.filter(r => r.status === 'acc').length;
  const wrong = quiz.items.filter((_, k) => quiz.results[k].status !== 'ok');
  el.innerHTML = `
    <h2 class="title">Risultato</h2>
    <p class="result-n">${ok}<span class="muted" style="font-size:1.5rem;font-weight:400"> su ${total}</span></p>
    <p class="lead">${acc ? `${plural(acc, 'errore', 'errori')} solo di accento, ` : ''}${plural(total - ok - acc, 'errore grave', 'errori gravi')}. Oggi: ${todayCount()} di ${state.settings.goal} risposte.</p>
    <ul class="recap">${quiz.items.map((q, k) => `<li><span>${esc(q.label)}</span><span class="s-${quiz.results[k].status}" lang="${q.input || L}">${esc(q.right)}</span></li>`).join('')}</ul>
    ${wrong.length ? `<button class="btn primary block" id="again">Ripeti le ${wrong.length} sbagliate</button>` : ''}
    <button class="btn block" id="new" style="margin-top:10px">Nuova interrogazione</button>`;
  $('#again', el)?.addEventListener('click', () => start(wrong, L));
  $('#new', el).onclick = renderSetup;
  app.updateHead();
}
