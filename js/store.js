// Local data: base vocabulary, the student's own words, quiz progress, word lists, reports, settings.
// Everything lives in localStorage on the phone; sync.js copies it to a private GitHub repo.

export const LANGS = ['en', 'fr', 'es'];
export const LANG_NAMES = { en: 'English', fr: 'Français', es: 'Español' };
export const LANG_IT = { en: 'inglese', fr: 'francese', es: 'spagnolo' };
export const SPEECH = { en: 'en-GB', fr: 'fr-FR', es: 'es-ES' };

const K = { base: 'voc.base', baseVer: 'voc.baseVer', user: 'voc.user', progress: 'voc.progress', settings: 'voc.settings', hidden: 'voc.hidden', lists: 'voc.lists', flags: 'voc.flags', days: 'voc.days', dirty: 'voc.dirty' };

const read = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

export const state = {
  base: [],
  baseVersion: read(K.baseVer, null),
  user: read(K.user, []),          // words added by the student (or edited copies of base words)
  hidden: read(K.hidden, []),      // ids of base words the student deleted
  progress: read(K.progress, {}),  // "id|lang" -> {box, due, ok, ko, acc, last}
  lists: read(K.lists, []),        // [{id, name, date, ids, updated, deleted?}]
  flags: read(K.flags, {}),        // entry id -> {on, note, updated}
  days: read(K.days, {}),          // "YYYY-MM-DD" -> answers given that day
  settings: Object.assign({ lang: 'fr', goal: 10, autoSync: true, ghOwner: 'sbarbaorama', ghRepo: 'verbum-data', ghToken: '', ghPath: 'vocabolario.json', ghBasePath: 'base-vocab.json', lastSync: null }, read(K.settings, {})),
};
// Earlier versions could store a Claude API key: the app no longer uses one, so erase it.
if ('apiKey' in state.settings || 'model' in state.settings) {
  delete state.settings.apiKey; delete state.settings.model;
  write(K.settings, state.settings);
}

// Anything the student changes marks the data as not yet copied to GitHub; sync.js listens.
const listeners = [];
export const onChange = fn => listeners.push(fn);
export const isDirty = () => localStorage.getItem(K.dirty) === '1';
export const markClean = () => localStorage.removeItem(K.dirty);
export const markDirty = () => localStorage.setItem(K.dirty, '1');
const touch = () => { localStorage.setItem(K.dirty, '1'); listeners.forEach(fn => fn()); };

export function saveUser() { write(K.user, state.user); touch(); }
export function saveHidden() { write(K.hidden, state.hidden); touch(); }
export function saveProgress() { write(K.progress, state.progress); touch(); }
const saveLists = () => { write(K.lists, state.lists); touch(); };
const saveFlags = () => { write(K.flags, state.flags); touch(); };
const saveDays = () => { write(K.days, state.days); touch(); };
export function saveSettings() { write(K.settings, state.settings); }
// The base vocabulary (2000+ words, a few MB) is too big for localStorage:
// the bundled copy comes from data/base-vocab.json (kept offline by the service worker),
// a copy pulled from the private repo is kept in Cache Storage.
const BASE_CACHE = 'verbum-base', BASE_KEY = 'repo-base-vocab.json';
localStorage.removeItem(K.base); // old builds kept it here
export async function setBase(entries, version, fromRepo = false) {
  state.base = entries; state.baseVersion = version;
  write(K.baseVer, version);
  if (fromRepo && 'caches' in self) {
    const c = await caches.open(BASE_CACHE);
    await c.put(BASE_KEY, new Response(JSON.stringify({ version, entries }), { headers: { 'Content-Type': 'application/json' } }));
    localStorage.setItem('voc.baseSrc', 'repo');
  }
}
export async function useBundledBase() {
  localStorage.removeItem('voc.baseSrc');
  if ('caches' in self) await caches.delete(BASE_CACHE);
  return loadBundledBase();
}

/** All visible entries: user copies override base entries with the same id. */
export function entries() {
  const byId = new Map();
  for (const e of state.base) if (!state.hidden.includes(e.id)) byId.set(e.id, e);
  for (const e of state.user) if (!e.deleted) byId.set(e.id, e);
  return [...byId.values()];
}
export const getEntry = id => entries().find(e => e.id === id);

export function upsertUser(entry) {
  entry.updated = Date.now();
  const i = state.user.findIndex(e => e.id === entry.id);
  if (i >= 0) state.user[i] = entry; else state.user.push(entry);
  saveUser();
}
export function removeEntry(id) {
  const i = state.user.findIndex(e => e.id === id);
  if (i >= 0) { state.user[i] = { id, deleted: true, updated: Date.now() }; }
  if (state.base.some(e => e.id === id) && !state.hidden.includes(id)) { state.hidden.push(id); saveHidden(); }
  saveUser();
}

export function newId(it) {
  const slug = it.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `u-${slug}-${Date.now().toString(36)}`;
}

/* ── Leitner progress: box 0 (new) … 5 (known) ─────────────────── */
const DAY = 86400000;
const INTERVALS = [0, 1, 2, 4, 8, 16]; // days before the next review, by box

export const prog = (id, lang) => state.progress[`${id}|${lang}`] || { box: 0, due: 0, ok: 0, ko: 0, acc: 0 };
export const isDue = (id, lang) => { const p = prog(id, lang); return p.box > 0 && p.due <= Date.now(); };

/** status: 'ok' | 'acc' (accent only) | 'bad'. Updates the memory box and today's count. */
export function record(id, lang, status) {
  bumpDay();
  const p = { acc: 0, ...prog(id, lang) };
  if (status === 'ok') { p.box = Math.min(5, p.box + 1); p.ok++; }
  else { p.box = 1; p.ko++; if (status === 'acc') p.acc++; }
  p.last = Date.now();
  p.due = Date.now() + INTERVALS[p.box] * DAY;
  state.progress[`${id}|${lang}`] = p;
  saveProgress();
}

/** Pick quiz words: due first, then new, then the weakest. Optionally only some ids, a topic, a filter. */
export function pickQuiz(lang, n = 10, { topic = '', ids = null, filter = null } = {}) {
  const only = ids && new Set(ids);
  const pool = entries().filter(e => e[lang]?.w && (!topic || e.topic === topic) && (!only || only.has(e.id)) && (!filter || filter(e)));
  const due = [], fresh = [], rest = [];
  for (const e of pool) {
    const p = prog(e.id, lang);
    if (p.box === 0) fresh.push(e); else if (p.due <= Date.now()) due.push(e); else rest.push(e);
  }
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  rest.sort((a, b) => prog(a.id, lang).box - prog(b.id, lang).box);
  return [...shuffle(due), ...shuffle(fresh), ...rest].slice(0, n);
}

export function counts(lang) {
  const all = entries().filter(e => e[lang]?.w);
  return { total: all.length, due: all.filter(e => isDue(e.id, lang)).length, known: all.filter(e => prog(e.id, lang).box >= 4).length };
}

/** Bundled base vocabulary: loaded on first run or when the app ships a newer version. */
export async function loadBundledBase() {
  if (localStorage.getItem('voc.baseSrc') === 'repo' && 'caches' in self) {
    const hit = await (await caches.open(BASE_CACHE)).match(BASE_KEY);
    if (hit) { const d = await hit.json(); state.base = d.entries; state.baseVersion = d.version; return d; }
  }
  const res = await fetch('data/base-vocab.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('Vocabolario base non trovato');
  const data = await res.json();
  await setBase(data.entries, data.version);
  return data;
}

/* ── daily goal ─────────────────────────────────────────────── */
export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const todayCount = () => state.days[dayKey()] || 0;
export function bumpDay() { state.days[dayKey()] = todayCount() + 1; saveDays(); }
/** Days in a row that reached the goal. Today counts once reached and does not break the run before that. */
export function streak() {
  const goal = state.settings.goal || 10;
  const d = new Date(); d.setHours(12, 0, 0, 0);
  let n = (state.days[dayKey(d)] || 0) >= goal ? 1 : 0;
  for (;;) {
    d.setDate(d.getDate() - 1);
    if ((state.days[dayKey(d)] || 0) < goal) return n;
    n++;
  }
}

/* ── mistakes ───────────────────────────────────────────────── */
export function mistakes(lang) {
  return entries().filter(e => e[lang]?.w && prog(e.id, lang).ko > 0)
    .map(entry => ({ entry, p: { acc: 0, ...prog(entry.id, lang) } }))
    .sort((a, b) => (b.p.ko - a.p.ko) || (a.p.box - b.p.box));
}

/* ── word lists (for a test) ────────────────────────────────── */
export const lists = () => state.lists.filter(l => !l.deleted);
export const getList = id => lists().find(l => l.id === id);
export function saveList(list) {
  const out = { ...list, id: list.id || `l-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, updated: Date.now() };
  const i = state.lists.findIndex(l => l.id === out.id);
  if (i >= 0) state.lists[i] = out; else state.lists.push(out);
  saveLists();
  return out;
}
export function addToList(id, ids) { const l = getList(id); if (l) saveList({ ...l, ids: [...new Set([...l.ids, ...ids])] }); }
export function removeFromList(id, entryId) { const l = getList(id); if (l) saveList({ ...l, ids: l.ids.filter(x => x !== entryId) }); }
export function deleteList(id) {
  const i = state.lists.findIndex(l => l.id === id);
  if (i >= 0) { state.lists[i] = { id, deleted: true, updated: Date.now() }; saveLists(); }
}
/** "18 sicure, 12 da ripassare": sure = box 3 or higher and not due. */
export function listStatus(list, lang) {
  const known = new Set(entries().filter(e => e[lang]?.w).map(e => e.id));
  const ids = list.ids.filter(id => known.has(id));
  const sure = ids.filter(id => prog(id, lang).box >= 3 && !isDue(id, lang)).length;
  return { total: ids.length, sure, todo: ids.length - sure };
}

export const itKey = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’]/g, "'")
  .replace(/^(il|lo|la|i|gli|le|un|uno|una)\s+|^(l|un)'/, '').replace(/\s+/g, ' ').trim();
/** Looks a word up by its Italian form, ignoring article, case and accents. */
export function findByItalian(it) {
  const key = itKey(it);
  return (key && entries().find(e => itKey(e.it) === key)) || null;
}

/* ── reported entries ───────────────────────────────────────── */
export const flagOf = id => (state.flags[id]?.on ? state.flags[id] : null);
export function setFlag(id, note) { state.flags[id] = { on: true, note, updated: Date.now() }; saveFlags(); }
export function clearFlag(id) { if (state.flags[id]?.on) { state.flags[id] = { on: false, note: '', updated: Date.now() }; saveFlags(); } }

export function exportAll() {
  return { app: 'vocabolario', exported: new Date().toISOString(), user: state.user, hidden: state.hidden, progress: state.progress, lists: state.lists, flags: state.flags, days: state.days };
}

/** Merge a remote snapshot: newest `updated` wins per word; progress keeps the most recent answer. */
export function mergeAll(remote, { silent = false } = {}) {
  if (!remote || remote.app !== 'vocabolario') throw new Error('File non riconosciuto');
  const byId = new Map(state.user.map(e => [e.id, e]));
  for (const r of remote.user || []) {
    const l = byId.get(r.id);
    if (!l || (r.updated || 0) > (l.updated || 0)) byId.set(r.id, r);
  }
  state.user = [...byId.values()];
  state.hidden = [...new Set([...state.hidden, ...(remote.hidden || [])])];
  for (const [k, r] of Object.entries(remote.progress || {})) {
    const l = state.progress[k];
    if (!l || (r.last || 0) > (l.last || 0)) state.progress[k] = r;
  }
  const lById = new Map(state.lists.map(l => [l.id, l]));
  for (const r of remote.lists || []) {
    const l = lById.get(r.id);
    if (!l || (r.updated || 0) > (l.updated || 0)) lById.set(r.id, r);
  }
  state.lists = [...lById.values()];
  for (const [k, r] of Object.entries(remote.flags || {})) {
    if (!state.flags[k] || (r.updated || 0) > (state.flags[k].updated || 0)) state.flags[k] = r;
  }
  for (const [k, n] of Object.entries(remote.days || {})) state.days[k] = Math.max(state.days[k] || 0, n);
  for (const k of ['user', 'hidden', 'progress', 'lists', 'flags', 'days']) write(K[k], state[k]);
  if (!silent) touch();
}
