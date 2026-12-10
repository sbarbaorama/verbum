// The "Studio" pages: daily goal, word lists, mistakes, reports, false friends, and many words at once.
import {
  state, LANG_IT, getEntry, prog, saveSettings, upsertUser, newId, todayCount, streak, mistakes,
  lists, getList, saveList, addToList, removeFromList, deleteList, listStatus, findByItalian, itKey, flagOf,
} from './store.js';
import { splitWords } from './exercises.js';
import { buildBulkPrompt, parseBulkReply, BULK_MAX } from './paste.js';
import { $, esc, icon, ramp, app, extra, toast, plural, claudeSteps, wireClaude } from './ui.js';
import { presetQuiz } from './quiz.js';

const when = date => date ? new Date(date + 'T12:00:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
const statusText = s => s.total ? `${plural(s.sure, 'sicura', 'sicure')} · ${s.todo} da ripassare` : 'ancora vuota';
const errorText = p => `${plural(p.ko, 'errore', 'errori')}${p.acc ? `, ${p.acc} di accento` : ''}`;
const wordRow = (e, L, side) => `<li><a class="row" href="#/voce/${encodeURIComponent(e.id)}"><span><span class="w" lang="${L}">${esc(e[L]?.w || '—')}</span><span class="it">${esc(e.it)}</span></span><span class="side">${side}</span></a></li>`;

/* ── Studio ──────────────────────────────────────────────────── */
export function renderStudy() {
  const el = $('#v-study'), L = app.lang;
  const goal = state.settings.goal || 10, done = todayCount(), days = streak();
  const all = lists().sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  const wrong = mistakes(L);
  const verbs = extra.verbs[L].map(v => ({ v, p: prog(`v-${v.v}`, L) })).filter(x => x.p.ko).sort((a, b) => b.p.ko - a.p.ko);
  const flagged = Object.keys(state.flags).filter(flagOf).map(getEntry).filter(Boolean);
  el.innerHTML = `
    <h2 class="title">Studio</h2>
    <p class="lead">${done >= goal ? 'Obiettivo di oggi raggiunto.' : `Oggi ${done} di ${goal} risposte.`} ${days ? `${plural(days, 'giorno', 'giorni')} di fila.` : 'La serie parte quando raggiungi l’obiettivo.'}</p>
    <div class="q-bar goal" role="img" aria-label="Obiettivo di oggi: ${done} di ${goal}">${Array.from({ length: goal }, (_, i) => `<i class="${i < done ? 'done' : ''}"></i>`).join('')}</div>
    <label class="field" style="margin-top:14px"><span>Obiettivo al giorno</span><select id="goal">${[5, 10, 20, 30].map(n => `<option value="${n}" ${n === goal ? 'selected' : ''}>${n} risposte</option>`).join('')}</select></label>

    <h3 class="sec">Liste per le verifiche</h3>
    <ul class="list">${all.map(l => `<li><a class="row" href="#/lista/${l.id}"><span><span class="w">${esc(l.name)}</span><span class="it">${l.date ? esc(when(l.date)) + ' · ' : ''}${statusText(listStatus(l, L))}</span></span></a></li>`).join('') || '<li class="empty">Raccogli qui le parole di un’unità e interrogati solo su quelle.</li>'}</ul>
    <form id="nl" autocomplete="off" class="new-list">
      <label class="field"><span>Nome della nuova lista</span><input name="name" placeholder="es. Verifica di francese: l’ambiente"></label>
      <label class="field"><span>Data della verifica (facoltativa)</span><input name="date" type="date"></label>
      <button class="btn block" type="submit">${icon('plus')} Crea lista</button>
    </form>

    <h3 class="sec">I miei errori in ${LANG_IT[L]}</h3>
    <ul class="list">${wrong.slice(0, 10).map(({ entry, p }) => wordRow(entry, L, errorText(p))).join('') || '<li class="empty">Ancora nessun errore: interrogati e compariranno qui.</li>'}</ul>
    ${wrong.length > 10 ? `<p class="muted">e altre ${wrong.length - 10}</p>` : ''}
    ${verbs.length ? `<p class="muted">Verbi: ${verbs.slice(0, 8).map(x => `<span lang="${L}">${esc(x.v.v)}</span> (${x.p.ko})`).join(', ')}</p>` : ''}
    ${wrong.length ? '<button class="btn primary block" id="qe">Interrogami sui miei errori</button>' : ''}

    ${flagged.length ? `<h3 class="sec">Voci segnalate</h3><ul class="list">${flagged.map(e => wordRow(e, L, esc(flagOf(e.id).note || 'da controllare'))).join('')}</ul>` : ''}

    <h3 class="sec">Falsi amici</h3>
    <a class="btn block" href="#/falsi">Parole che ingannano in ${LANG_IT[L]}</a>`;
  $('#goal', el).onchange = ev => { state.settings.goal = +ev.target.value; saveSettings(); renderStudy(); };
  $('#nl', el).onsubmit = ev => {
    ev.preventDefault();
    const name = ev.target.elements.name.value.trim();
    if (!name) { ev.target.elements.name.focus(); toast('Dai un nome alla lista.'); return; }
    const l = saveList({ name, date: ev.target.elements.date.value, ids: [] });
    location.hash = '#/lista/' + l.id;
  };
  $('#qe', el)?.addEventListener('click', () => presetQuiz('errori'));
}

/* ── one list ────────────────────────────────────────────────── */
export function renderWordList(id) {
  const el = $('#v-study'), L = app.lang, list = getList(id);
  const back = `<a class="back" href="#/studio">${icon('back')} Studio</a>`;
  if (!list) { el.innerHTML = `${back}<p class="empty"><b>Lista non trovata.</b>Forse è stata eliminata.</p>`; return; }
  const words = list.ids.map(getEntry).filter(Boolean);
  el.innerHTML = `
    ${back}
    <h2 class="title">${esc(list.name)}</h2>
    <p class="lead">${list.date ? `Verifica ${esc(when(list.date))}. ` : ''}${words.length ? `${plural(words.length, 'parola', 'parole')}: ${statusText(listStatus(list, L))} in ${LANG_IT[L]}.` : 'La lista è vuota.'}</p>
    ${words.length ? '<button class="btn primary block" id="ql">Interrogami su questa lista</button>' : ''}
    <a class="btn block" href="#/molte/${list.id}" style="margin-top:8px">${icon('plus')} Aggiungi parole</a>
    <ul class="list">${words.map(e => `<li class="removable"><a class="row" href="#/voce/${encodeURIComponent(e.id)}"><span><span class="w" lang="${L}">${esc(e[L]?.w || '—')}</span><span class="it">${esc(e.it)}</span></span>${ramp(prog(e.id, L).box)}</a><button class="icon-btn" data-rm="${esc(e.id)}" aria-label="Togli ${esc(e.it)} dalla lista">${icon('trash')}</button></li>`).join('')}</ul>
    <div class="actions"><button class="btn block" id="dl">Elimina la lista</button></div>`;
  $('#ql', el)?.addEventListener('click', () => presetQuiz(list.id));
  el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { removeFromList(list.id, b.dataset.rm); renderWordList(id); });
  $('#dl', el).onclick = () => {
    if (!confirm(`Eliminare la lista «${list.name}»? Le parole restano nel vocabolario.`)) return;
    deleteList(list.id); location.hash = '#/studio';
  };
}

/* ── many words at once ──────────────────────────────────────── */
const BULK = 'voc.bulk';

/** Saves the entries of a Claude reply; keeps the student's wording of the Italian when Claude changed it. */
function saveBulk(got, asked) {
  return got.map((g, i) => {
    const wanted = got.length === asked.length ? asked[i] : g.it;
    const it = itKey(g.it) === itKey(wanted) ? g.it : wanted;
    const found = findByItalian(it);
    if (found) return found.id;
    const entry = { ...g, id: newId(it), src: 'user', it };
    upsertUser(entry);
    return entry.id;
  });
}

export function renderBulk(listId) {
  const el = $('#v-bulk');
  let draft = {};
  try { draft = JSON.parse(localStorage.getItem(BULK)) || {}; } catch { draft = {}; }
  const dest = listId || draft.dest || '';
  el.innerHTML = `
    <h2 class="title">Molte parole insieme</h2>
    <p class="lead">Scrivi o incolla l’elenco in italiano, una parola per riga o separate da virgole.</p>
    <label class="field"><span>Parole</span><textarea id="words" rows="7" autocapitalize="off" placeholder="il riciclo&#10;i rifiuti&#10;sprecare">${esc(draft.text || '')}</textarea></label>
    <label class="field"><span>Mettile nella lista</span><select id="dest">
      <option value="">Nessuna lista</option>
      ${lists().map(l => `<option value="${l.id}" ${dest === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}
      <option value="new" ${dest === 'new' ? 'selected' : ''}>Nuova lista…</option>
    </select></label>
    <label class="field" id="name-field" hidden><span>Nome della nuova lista</span><input id="name" value="${esc(draft.name || '')}" placeholder="es. Unità 4"></label>
    <p id="found" aria-live="polite"></p>
    <button class="btn block" id="add" hidden></button>
    <div id="ask" hidden><span class="lab" style="margin-top:22px">Parole nuove: chiedile a Claude</span>${claudeSteps()}</div>`;
  const text = $('#words', el), sel = $('#dest', el), name = $('#name', el);
  const keep = () => localStorage.setItem(BULK, JSON.stringify({ text: text.value, dest: sel.value, name: name.value }));
  const split = () => {
    const found = [], missing = [];
    for (const w of splitWords(text.value)) { const e = findByItalian(w); if (e) found.push(e); else missing.push(w); }
    return { found, missing };
  };
  // The chosen list, creating it the first time it is needed.
  const target = () => {
    if (sel.value !== 'new') return sel.value;
    const l = saveList({ name: name.value.trim() || `Lista del ${new Date().toLocaleDateString('it-IT')}`, date: '', ids: [] });
    sel.insertAdjacentHTML('beforeend', `<option value="${l.id}">${esc(l.name)}</option>`);
    sel.value = l.id; $('#name-field', el).hidden = true; keep();
    return l.id;
  };
  const refresh = () => {
    const { found, missing } = split();
    $('#name-field', el).hidden = sel.value !== 'new';
    $('#found', el).textContent = found.length || missing.length
      ? `${plural(found.length, 'parola è già', 'parole sono già')} nel vocabolario · ${plural(missing.length, 'nuova', 'nuove')}${missing.length > BULK_MAX ? ` (le chiedo a gruppi di ${BULK_MAX})` : ''}.` : '';
    const add = $('#add', el);
    add.hidden = !found.length || !sel.value;
    add.textContent = `Metti nella lista ${found.length === 1 ? 'quella già presente' : `le ${found.length} già presenti`}`;
    $('#ask', el).hidden = !missing.length;
  };
  text.oninput = name.oninput = () => { keep(); refresh(); };
  sel.onchange = () => { keep(); refresh(); };
  $('#add', el).onclick = () => {
    const ids = split().found.map(e => e.id), l = target();
    addToList(l, ids);
    toast(`${plural(ids.length, 'parola messa', 'parole messe')} nella lista.`);
    if (!split().missing.length) { localStorage.removeItem(BULK); location.hash = '#/lista/' + l; }
  };
  wireClaude($('#ask', el), {
    request: () => buildBulkPrompt(split().missing.slice(0, BULK_MAX)),
    read: reply => {
      const got = parseBulkReply(reply);
      const { found, missing } = split();
      const ids = saveBulk(got, missing.slice(0, BULK_MAX));
      const l = sel.value ? target() : '';
      if (l) addToList(l, [...found.map(e => e.id), ...ids]);
      app.updateHead();
      const left = split().missing.length;
      refresh();
      if (!left) {
        localStorage.removeItem(BULK);
        toast(`${plural(ids.length, 'parola aggiunta', 'parole aggiunte')}.`);
        location.hash = l ? '#/lista/' + l : '#/voci';
        return '';
      }
      return `${plural(ids.length, 'parola aggiunta', 'parole aggiunte')}, ne ${left === 1 ? 'resta 1' : `restano ${left}`}: copia di nuovo la richiesta.`;
    },
  });
  refresh();
}

/* ── false friends ───────────────────────────────────────────── */
export function renderFriends() {
  const el = $('#v-study'), L = app.lang;
  el.innerHTML = `
    <a class="back" href="#/studio">${icon('back')} Studio</a>
    <h2 class="title">Falsi amici</h2>
    <p class="lead">Sembrano italiane ma in ${LANG_IT[L]} vogliono dire altro.</p>
    <ul class="list friends">${extra.friends[L].map(f => `<li><span class="w" lang="${L}">${esc(f.w)}</span><span class="it">vuol dire «${esc(f.means)}», non «${esc(f.it)}»</span><span class="it">«${esc(f.it)}» si dice <b lang="${L}">${esc(f.say)}</b></span></li>`).join('')}</ul>`;
}
