import {
  state, LANGS, LANG_NAMES, LANG_IT, entries, getEntry, upsertUser, removeEntry, newId,
  prog, isDue, counts, loadBundledBase, useBundledBase, saveSettings, saveProgress, exportAll, mergeAll,
  lists, addToList, removeFromList, flagOf, setFlag, clearFlag, onChange,
} from './store.js';
import { norm, splitArticle } from './grade.js';
import { syncNow, pullBase, pushBase, autoSync, scheduleSync } from './sync.js';
import { buildPrompt, parseReply } from './paste.js';
import { falseFriendFor } from './exercises.js';
import { $, esc, icon, ramp, fold, app, extra, loadExtra, toast, speak, claudeSteps, wireClaude } from './ui.js';
import { openQuiz } from './quiz.js';
import { renderStudy, renderWordList, renderBulk, renderFriends } from './study.js';

/* ── language (thumb-index) ─────────────────────────────────── */
function setLang(l) {
  app.lang = l; state.settings.lang = l; saveSettings();
  document.body.dataset.lang = l;
  $('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--' + l).trim();
  for (const t of document.querySelectorAll('.tab')) t.setAttribute('aria-pressed', String(t.dataset.l === l));
  route();
}
function updateHead() {
  $('#lang-name').textContent = LANG_NAMES[app.lang];
  const c = counts(app.lang);
  $('#lang-count').innerHTML = `${c.total} voci · ${c.due ? `<b>${c.due}</b> da ripassare` : 'nessun ripasso oggi'}`;
}
app.updateHead = updateHead;
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => setLang(t.dataset.l)));

/* ── router ──────────────────────────────────────────────────── */
const views = ['list', 'entry', 'quiz', 'study', 'add', 'bulk', 'settings'];
const NAV = { entry: 'list', bulk: 'add' };
function show(v) {
  for (const id of views) {
    const el = $('#v-' + id);
    const on = id === v;
    if (on && el.hidden) { el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); }
    el.hidden = !on;
  }
  const navKey = NAV[v] || v;
  document.querySelectorAll('.nav a').forEach(a => { if (a.dataset.v === navKey) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
function route() {
  const [, name, arg] = (location.hash || '#/voci').split('/');
  const id = decodeURIComponent(arg || '');
  updateHead();
  switch (name) {
    case 'voce': renderEntry(id); show('entry'); break;
    case 'interroga': openQuiz(); show('quiz'); break;
    case 'studio': renderStudy(); show('study'); break;
    case 'lista': renderWordList(id); show('study'); break;
    case 'falsi': renderFriends(); show('study'); break;
    case 'aggiungi': renderEditor(null); show('add'); break;
    case 'molte': renderBulk(id); show('bulk'); break;
    case 'modifica': renderEditor(id); show('add'); break;
    case 'impostazioni': renderSettings(); show('settings'); break;
    default: renderList(); show('list');
  }
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

/* ── list ────────────────────────────────────────────────────── */
const listState = { q: '', filter: 'tutte' };
function renderList() {
  const el = $('#v-list'), lang = app.lang;
  const all = entries().filter(e => e[lang]?.w);
  const topics = [...new Set(all.map(e => e.topic).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'it'));
  el.innerHTML = `
    <label class="search">${icon('search')}<span class="sr">Cerca</span>
      <input id="q" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Cerca in italiano o in ${LANG_IT[lang]}" value="${esc(listState.q)}"></label>
    <div class="filters" role="group" aria-label="Filtra">
      ${['tutte', 'da ripassare', 'mie parole', ...topics].map(f => `<button class="chip" data-f="${esc(f)}" aria-pressed="${listState.filter === f}">${esc(f)}</button>`).join('')}
    </div>
    <ul class="list" id="list"></ul>`;
  const fill = () => {
    const q = fold(listState.q);
    let rows = all;
    if (listState.filter === 'da ripassare') rows = rows.filter(e => isDue(e.id, lang));
    else if (listState.filter === 'mie parole') rows = rows.filter(e => e.src === 'user');
    else if (listState.filter !== 'tutte') rows = rows.filter(e => e.topic === listState.filter);
    if (q) rows = rows.filter(e => [e.it, e[lang].w, ...(e[lang].s || [])].some(s => fold(s).includes(q)));
    const key = new Map(rows.map(e => [e, [isDue(e.id, lang) ? 0 : 1, splitArticle('it', fold(e.it)).core]]));
    rows.sort((a, b) => { const ka = key.get(a), kb = key.get(b); return (ka[0] - kb[0]) || (ka[1] < kb[1] ? -1 : ka[1] > kb[1] ? 1 : 0); });
    shown = rows; drawn = 0;
    $('#list').innerHTML = rows.length ? '' : `<li class="empty"><b>Nessuna voce trovata.</b>${q ? `Vuoi aggiungere «${esc(listState.q)}»? <a href="#/aggiungi" id="add-q">Aggiungila</a>.` : 'Cambia filtro o aggiungi una parola.'}</li>`;
    more();
  };
  // Long lists are drawn in pages of 80 rows as the student scrolls.
  let shown = [], drawn = 0;
  const sentinel = document.createElement('li'); sentinel.className = 'more'; sentinel.setAttribute('aria-hidden', 'true');
  const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) more(); }, { rootMargin: '600px' });
  const more = () => {
    const page = shown.slice(drawn, drawn + 80); drawn += page.length;
    sentinel.remove();
    $('#list').insertAdjacentHTML('beforeend', page.map(e => `
      <li class="${isDue(e.id, lang) ? 'due' : ''}"><button data-id="${esc(e.id)}">
        <span class="w" lang="${lang}">${esc(e[lang].w)}</span>
        <span class="meta">${ramp(prog(e.id, lang).box)}${e.src === 'user' ? '<span class="tag">mia</span>' : ''}</span>
        <span class="it">${esc(e.it)}</span>
      </button></li>`).join(''));
    if (drawn < shown.length) { $('#list').append(sentinel); io.observe(sentinel); }
  };
  fill();
  let qt; $('#q', el).addEventListener('input', e => { listState.q = e.target.value; clearTimeout(qt); qt = setTimeout(fill, 120); });
  el.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => { listState.filter = c.dataset.f; el.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', String(x === c))); fill(); }));
  $('#list', el).addEventListener('click', e => {
    const b = e.target.closest('button[data-id]'); if (b) location.hash = '#/voce/' + encodeURIComponent(b.dataset.id);
    if (e.target.id === 'add-q') editorPrefill = listState.q;
  });
}

/* ── entry ───────────────────────────────────────────────────── */
function boldHead(sentence, word, l) {
  const core = splitArticle(l, norm(word)).core.split(' ')[0];
  if (!core || core.length < 3) return esc(sentence);
  const stem = core.slice(0, Math.max(3, core.length - 2));
  const re = new RegExp(`(${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\p{L}*)`, 'iu');
  return esc(sentence).replace(re, '<span class="hw">$1</span>');
}
function renderEntry(id) {
  const el = $('#v-entry'), lang = app.lang;
  const e = getEntry(id);
  if (!e) { el.innerHTML = `<button class="back" onclick="history.back()">${icon('back')} Indietro</button><p class="empty"><b>Voce non trovata.</b>Forse è stata eliminata.</p>`; return; }
  const d = e[lang] || { w: '', s: [], a: [], e: [] };
  const p = prog(e.id, lang);
  const friends = falseFriendFor(extra.friends, lang, e), flag = flagOf(e.id), inLists = lists();
  el.innerHTML = `
    <button class="back" id="back">${icon('back')} Voci</button>
    <div class="lemma-row">
      <h2 class="lemma" lang="${lang}">${esc(d.w || '—')}</h2>
      ${d.w ? `<button class="icon-btn" id="say" aria-label="Ascolta la pronuncia">${icon('sound')}</button>` : ''}
    </div>
    <p class="gloss">${esc(e.it)}${e.topic ? ` · ${esc(e.topic)}` : ''}</p>
    ${friends.map(f => `<p class="note"><b>Falso amico.</b> <span lang="${lang}">${esc(f.w)}</span> vuol dire «${esc(f.means)}»; «${esc(f.it)}» si dice <span lang="${lang}">${esc(f.say)}</span>.</p>`).join('')}
    <hr class="rule">
    <span class="lab">≈ Sinonimi</span>
    <p class="syn" lang="${lang}">${d.s?.length ? d.s.map(esc).join(', ') : '<span class="muted">nessun sinonimo indicato</span>'}</p>
    <span class="lab">≠ Contrari</span>
    <p class="syn" lang="${lang}">${d.a?.length ? d.a.map(esc).join(', ') : '<span class="muted">nessun contrario diretto</span>'}</p>
    <span class="lab">Esempi</span>
    ${(d.e || []).map(([s, t]) => `<p class="ex"><span lang="${lang}">${boldHead(s, d.w, lang)}</span> <button class="icon-btn ex-say" data-say="${esc(s)}" aria-label="Ascolta la frase">${icon('sound')}</button><span class="tr">${esc(t || '')}</span></p>`).join('') || '<p class="muted">Nessun esempio.</p>'}
    <hr class="rule">
    <span class="lab">Nelle altre lingue</span>
    <ul class="others">${LANGS.filter(l => l !== lang && e[l]?.w).map(l => `<li><span class="k ${l}">${l.toUpperCase()}</span><a href="#/voce/${encodeURIComponent(e.id)}" data-l="${l}" lang="${l}">${esc(e[l].w)}</a></li>`).join('')}</ul>
    <hr class="rule">
    <span class="lab">Memoria</span>
    ${ramp(p.box, true)} <span class="muted" style="font-size:.9375rem;margin-left:8px">${p.box === 0 ? 'mai interrogata' : `${p.ok} giuste, ${p.ko} sbagliate${isDue(e.id, lang) ? ' · da ripassare oggi' : ''}`}</span>
    <hr class="rule">
    <span class="lab">Liste</span>
    ${inLists.length ? `<div class="filters wrap" role="group" aria-label="Liste per le verifiche">${inLists.map(l => `<button class="chip" data-list="${l.id}" aria-pressed="${l.ids.includes(e.id)}">${esc(l.name)}</button>`).join('')}</div>` : '<p class="muted" style="margin:0">Crea una lista in <a href="#/studio">Studio</a> per raccogliere le parole di una verifica.</p>'}
    ${flag ? `<div class="note err"><b>Segnalata:</b> ${esc(flag.note || 'da controllare')}</div>` : ''}
    <form id="rep" hidden autocomplete="off" style="margin-top:14px">
      <label class="field"><span>Che cosa non va?</span><input name="what" placeholder="es. il secondo esempio è sbagliato"></label>
      <button class="btn block" type="submit">Salva la segnalazione</button>
    </form>
    <div class="actions">
      <a class="btn" href="#/modifica/${encodeURIComponent(e.id)}">${icon('pen')} ${flag ? 'Correggi' : 'Modifica'}</a>
      ${flag ? '<button class="btn" id="solved">Risolta</button>' : '<button class="btn" id="report">Segnala errore</button>'}
      <button class="btn" id="del">${icon('trash')} Elimina</button>
    </div>`;
  el.querySelectorAll('[data-list]').forEach(b => b.onclick = () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    if (on) addToList(b.dataset.list, [e.id]); else removeFromList(b.dataset.list, e.id);
    b.setAttribute('aria-pressed', String(on));
  });
  $('#report', el)?.addEventListener('click', () => { const f = $('#rep', el); f.hidden = false; f.elements.what.focus(); });
  $('#rep', el).onsubmit = ev => { ev.preventDefault(); setFlag(e.id, ev.target.elements.what.value.trim()); toast('Segnalazione salvata: la trovi in Studio.'); renderEntry(id); };
  $('#solved', el)?.addEventListener('click', () => { clearFlag(e.id); renderEntry(id); });
  $('#back', el).onclick = () => { location.hash = '#/voci'; };
  $('#say', el)?.addEventListener('click', () => speak(d.w));
  el.querySelectorAll('[data-say]').forEach(b => b.addEventListener('click', () => speak(b.dataset.say)));
  el.querySelectorAll('.others a').forEach(a => a.addEventListener('click', ev => { ev.preventDefault(); setLang(a.dataset.l); }));
  $('#del', el).onclick = () => {
    if (!confirm(`Eliminare «${e.it}» dal vocabolario?`)) return;
    removeEntry(e.id); toast('Voce eliminata.'); location.hash = '#/voci';
  };
}

/* ── add / edit ──────────────────────────────────────────────── */
let editorPrefill = '';
const joinList = a => (a || []).join(', ');
const joinEx = a => (a || []).map(([s, t]) => `${s} | ${t || ''}`).join('\n');
const splitList = s => s.split(',').map(x => x.trim()).filter(Boolean);
const splitEx = s => s.split('\n').map(x => x.trim()).filter(Boolean).map(x => { const [a, b] = x.split('|'); return [a.trim(), (b || '').trim()]; });

function renderEditor(id) {
  const el = $('#v-add');
  const existing = id ? getEntry(id) : null;
  const e = existing ? structuredClone(existing) : { it: editorPrefill || '', topic: '', en: {}, fr: {}, es: {} };
  // A new word is kept as a draft: the student leaves the app to ask Claude and must find it again.
  let draft = null;
  if (!existing) {
    try { draft = JSON.parse(localStorage.getItem(DRAFT)); } catch { draft = null; }
    if (editorPrefill && draft?.it !== editorPrefill) draft = null;
  }
  editorPrefill = '';
  const block = l => `
    <fieldset class="lang-block" style="--c:var(--${l});border-left:0;border-right:0;border-bottom:0;padding-left:0;padding-right:0">
      <h3>${LANG_NAMES[l]}</h3>
      <label class="field"><span>Parola</span><input name="${l}-w" lang="${l}" autocapitalize="off" spellcheck="false" value="${esc(e[l]?.w)}" placeholder="con l'articolo, es. ${l === 'en' ? 'the choice' : l === 'fr' ? 'le choix' : 'la elección'}"></label>
      <label class="field"><span>≈ Sinonimi</span><input name="${l}-s" lang="${l}" autocapitalize="off" value="${esc(joinList(e[l]?.s))}" placeholder="separati da virgola"></label>
      <label class="field"><span>≠ Contrari</span><input name="${l}-a" lang="${l}" autocapitalize="off" value="${esc(joinList(e[l]?.a))}" placeholder="separati da virgola"></label>
      <label class="field"><span>Esempi</span><textarea name="${l}-e" lang="${l}" placeholder="Una frase per riga: frase | traduzione">${esc(joinEx(e[l]?.e))}</textarea></label>
    </fieldset>`;
  el.innerHTML = `
    <h2 class="title">${existing ? 'Modifica voce' : 'Nuova parola'}</h2>
    <p class="lead">${existing ? 'Correggi o completa la voce.' : 'Scrivi la parola in italiano e fatti preparare la voce da Claude, oppure compila i campi a mano.'}</p>
    ${existing ? '' : '<a class="btn block" href="#/molte" style="margin-bottom:18px">Molte parole insieme</a>'}
    <form id="ed" novalidate>
      <label class="field"><span>Parola italiana</span><input name="it" required autocapitalize="off" value="${esc(e.it)}" placeholder="es. la scelta"></label>
      <label class="field"><span>Nota (facoltativa)</span><input name="note" value="${esc(existing ? flagOf(existing.id)?.note : '')}" placeholder="significato o contesto, es. «nel senso di decisione»"><small>Aiuta quando la parola ha più significati.</small></label>
      <div id="claude"><span class="lab" style="margin-top:22px">Con la chat di Claude</span>${claudeSteps()}</div>
      <label class="field" style="margin-top:18px"><span>Argomento</span><input name="topic" value="${esc(e.topic)}" placeholder="es. ambiente" list="topics"></label>
      <datalist id="topics">${[...new Set(entries().map(x => x.topic).filter(Boolean))].map(t => `<option value="${esc(t)}">`).join('')}</datalist>
      ${LANGS.map(block).join('')}
      <div class="actions"><button class="btn primary block" type="submit">Salva la voce</button></div>
    </form>`;
  const f = $('#ed', el);
  const val = n => f.elements[n].value.trim();
  if (draft) for (const [n, v] of Object.entries(draft)) if (f.elements[n]) f.elements[n].value = v;
  const keep = () => { if (!existing) localStorage.setItem(DRAFT, JSON.stringify(Object.fromEntries(new FormData(f)))); };
  f.addEventListener('input', keep);

  const fillForm = g => {
    if (g.it) f.elements.it.value = g.it;
    if (!val('topic')) f.elements.topic.value = g.topic || '';
    for (const l of LANGS) {
      if (!g[l]?.w) continue;
      f.elements[`${l}-w`].value = g[l].w; f.elements[`${l}-s`].value = joinList(g[l].s);
      f.elements[`${l}-a`].value = joinList(g[l].a); f.elements[`${l}-e`].value = joinEx(g[l].e);
    }
    keep();
  };
  const known = () => Object.fromEntries(LANGS.map(l => [l, existing ? '' : val(`${l}-w`)]));
  wireClaude($('#claude', el), {
    request: () => {
      const it = val('it');
      if (!it) { f.elements.it.focus(); toast('Scrivi prima la parola italiana.'); return null; }
      keep();
      return buildPrompt(it, val('note'), known());
    },
    read: reply => { fillForm(parseReply(reply)); return 'Voce pronta. Controllala e premi «Salva la voce».'; },
  });
  f.onsubmit = ev => {
    ev.preventDefault();
    const it = val('it');
    if (!it) { f.elements.it.focus(); toast('Manca la parola italiana.'); return; }
    if (!LANGS.some(l => val(`${l}-w`))) { toast('Scrivi almeno una traduzione, oppure fattela preparare da Claude.'); return; }
    const out = { id: existing?.id || newId(it), src: existing?.src === 'base' ? 'base' : 'user', it, topic: val('topic') };
    for (const l of LANGS) out[l] = { w: val(`${l}-w`), s: splitList(val(`${l}-s`)), a: splitList(val(`${l}-a`)), e: splitEx(val(`${l}-e`)) };
    upsertUser(out);
    clearFlag(out.id);
    if (!existing) localStorage.removeItem(DRAFT);
    toast(existing ? 'Voce aggiornata.' : 'Parola aggiunta al vocabolario.');
    location.hash = '#/voce/' + encodeURIComponent(out.id);
  };
}

const DRAFT = 'voc.draft';

/* ── settings ────────────────────────────────────────────────── */
function renderSettings() {
  const el = $('#v-settings'), s = state.settings, lang = app.lang;
  const last = s.lastSync ? new Date(s.lastSync).toLocaleString('it-IT') : 'mai';
  el.innerHTML = `
    <h2 class="title">Impostazioni</h2>
    <form id="st" autocomplete="off">
      <span class="lab" style="margin-top:28px">Repository GitHub privato</span>
      <label class="field"><span>Utente o organizzazione</span><input name="ghOwner" autocapitalize="off" value="${esc(s.ghOwner)}" placeholder="es. mario-rossi"></label>
      <label class="field"><span>Repository</span><input name="ghRepo" autocapitalize="off" value="${esc(s.ghRepo)}" placeholder="es. vocabolario-dati"></label>
      <label class="field"><span>Token di accesso</span><input name="ghToken" type="password" value="${esc(s.ghToken)}" placeholder="github_pat_…"><small>Token «fine-grained» limitato a quel solo repository, permesso Contents: lettura e scrittura.</small></label>
      <label class="field"><span>File dei tuoi dati</span><input name="ghPath" value="${esc(s.ghPath)}"></label>
      <label class="field"><span>File del vocabolario base</span><input name="ghBasePath" value="${esc(s.ghBasePath)}"></label>
      <button class="btn primary block" type="submit">Salva impostazioni</button>
    </form>
    <hr class="rule">
    <span class="lab">Sincronizzazione</span>
    <p class="muted" style="margin:0 0 12px;font-size:.9375rem">Ultima sincronizzazione: ${esc(last)}</p>
    ${s.syncError ? `<p class="note err">L’ultima sincronizzazione automatica non è riuscita: ${esc(s.syncError)}</p>` : ''}
    <label class="check"><input type="checkbox" id="auto" ${s.autoSync ? 'checked' : ''}> Sincronizza da sola (serve il token)</label>
    <div class="actions" style="margin-top:0">
      <button class="btn block" id="sync">${icon('sync')} Sincronizza ora</button>
      <button class="btn block" id="pull">Aggiorna il vocabolario base dal repository</button>
      <button class="btn block" id="push">Copia il vocabolario base nel repository</button>
      ${localStorage.getItem('voc.baseSrc') === 'repo' ? '<button class="btn block" id="bundled">Torna al vocabolario base dell’app</button>' : ''}
    </div>
    <div id="sync-msg"></div>
    <hr class="rule">
    <span class="lab">Backup</span>
    <div class="actions" style="margin-top:0">
      <button class="btn block" id="exp">Esporta i miei dati</button>
      <label class="btn block" style="cursor:pointer">Importa un backup<input type="file" id="imp" accept="application/json" hidden></label>
      <button class="btn block" id="reset">Azzera i progressi di ${LANG_IT[lang]}</button>
    </div>
    <hr class="rule">
    <span class="lab">App</span>
    <div id="install-box">${installHtml()}</div>
    <p class="muted" style="font-size:.875rem;margin-top:22px">Vocabolario base: ${state.base.length} voci · versione ${esc(state.baseVersion || '—')}</p>`;
  $('#install', el)?.addEventListener('click', install);
  $('#auto', el).onchange = ev => { s.autoSync = ev.target.checked; saveSettings(); if (s.autoSync) autoSync(); };
  const f = $('#st', el);
  f.onsubmit = ev => {
    ev.preventDefault();
    for (const k of ['ghOwner', 'ghRepo', 'ghToken', 'ghPath', 'ghBasePath']) s[k] = f.elements[k].value.trim();
    saveSettings(); toast('Impostazioni salvate.'); autoSync();
  };
  const run = async (btn, fn) => {
    const b = $(btn, el); b.setAttribute('aria-busy', 'true'); b.disabled = true;
    try { $('#sync-msg', el).innerHTML = `<p class="note ok">${esc(await fn())}</p>`; updateHead(); }
    catch (err) { $('#sync-msg', el).innerHTML = `<p class="note err">${esc(err.message)}</p>`; }
    finally { b.disabled = false; b.removeAttribute('aria-busy'); b.disabled = false; }
  };
  $('#sync', el).onclick = () => run('#sync', async () => { const r = await syncNow(); return `Sincronizzato: ${r.words} parole tue salvate nel repository.`; });
  $('#pull', el).onclick = () => run('#pull', async () => `Vocabolario base aggiornato: ${await pullBase()} voci.`);
  $('#bundled', el)?.addEventListener('click', () => run('#bundled', async () => { const d = await useBundledBase(); return `Ora usi il vocabolario base dell'app: ${d.entries.length} voci.`; }));
  $('#push', el).onclick = () => run('#push', async () => { await pushBase(); return `Copiato in ${s.ghBasePath}. Da ora puoi modificarlo lì e aggiornarlo dall'app.`; });
  $('#exp', el).onclick = () => {
    const blob = new Blob([JSON.stringify(exportAll(), null, 1)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `vocabolario-${new Date().toISOString().slice(0, 10)}.json` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#imp', el).onchange = async ev => {
    const file = ev.target.files[0]; if (!file) return;
    try { mergeAll(JSON.parse(await file.text())); toast('Backup importato.'); updateHead(); }
    catch (err) { toast('Importazione non riuscita: ' + err.message, 4000); }
  };
  $('#reset', el).onclick = () => {
    if (!confirm(`Azzerare i progressi delle interrogazioni di ${LANG_IT[lang]}? Le parole restano.`)) return;
    for (const k of Object.keys(state.progress)) if (k.endsWith('|' + lang)) delete state.progress[k];
    saveProgress(); toast('Progressi azzerati.'); updateHead();
  };
}

/* ── PWA: install, updates, offline ──────────────────────────── */
let installEvent = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function installHtml() {
  if (standalone()) return '<p class="muted" style="margin:0;font-size:.9375rem">Verbum è installata su questo dispositivo.</p>';
  if (installEvent) return '<button class="btn primary block" id="install">Installa l\'app</button>';
  if (isIOS()) return '<p class="note" style="margin:0">Per installarla: tocca <b>Condividi</b> in Safari, poi <b>Aggiungi alla schermata Home</b>.</p>';
  return '<p class="muted" style="margin:0;font-size:.9375rem">Per installarla usa il menu del browser: <b>Installa app</b> o <b>Aggiungi a schermata Home</b>.</p>';
}
async function install() {
  if (!installEvent) return;
  installEvent.prompt();
  await installEvent.userChoice.catch(() => {});
  installEvent = null;
  const box = $('#install-box'); if (box) box.innerHTML = installHtml();
}
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); installEvent = e;
  const box = $('#install-box'); if (box) { box.innerHTML = installHtml(); $('#install')?.addEventListener('click', install); }
  if (!localStorage.getItem('voc.installHint')) {
    localStorage.setItem('voc.installHint', '1');
    toast('Puoi installare Verbum sul telefono.', 8000, { label: 'Installa', run: install });
  }
});
window.addEventListener('appinstalled', () => { installEvent = null; toast('Verbum è installata.'); });

const setOnline = () => document.body.classList.toggle('offline', !navigator.onLine);
window.addEventListener('online', () => { setOnline(); toast('Di nuovo online.'); autoSync(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') autoSync(true); });
window.addEventListener('offline', () => { setOnline(); toast('Sei offline: puoi studiare e interrogarti, Claude e la sincronizzazione aspettano la connessione.', 5000); });

async function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  const reg = await navigator.serviceWorker.register('sw.js');
  const offer = w => toast('È disponibile una nuova versione di Verbum.', 0, { label: 'Aggiorna', run: () => w.postMessage('skipWaiting') });
  if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const w = reg.installing;
    w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
  });
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading) { reloading = true; location.reload(); } });
  setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
}

/* ── boot ────────────────────────────────────────────────────── */
(async function boot() {
  setOnline();
  try { await loadBundledBase(); }
  catch (err) { if (!state.base.length) toast('Vocabolario base non disponibile: ' + err.message, 5000); }
  await loadExtra().catch(() => {});
  setLang(app.lang);
  onChange(scheduleSync);
  autoSync();
  registerSW().catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
})();
