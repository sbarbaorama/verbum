// Local data: base vocabulary, the student's own words, quiz progress, settings.
// Everything lives in localStorage on the phone; sync.js copies it to a private GitHub repo.

export const LANGS = ['en', 'fr', 'es'];
export const LANG_NAMES = { en: 'English', fr: 'Français', es: 'Español' };
export const LANG_IT = { en: 'inglese', fr: 'francese', es: 'spagnolo' };
export const SPEECH = { en: 'en-GB', fr: 'fr-FR', es: 'es-ES' };

const K = { base: 'voc.base', baseVer: 'voc.baseVer', user: 'voc.user', progress: 'voc.progress', settings: 'voc.settings', hidden: 'voc.hidden' };

const read = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

export const state = {
  base: [],
  baseVersion: read(K.baseVer, null),
  user: read(K.user, []),          // words added by the student (or edited copies of base words)
  hidden: read(K.hidden, []),      // ids of base words the student deleted
  progress: read(K.progress, {}),  // "id|lang" -> {box, due, ok, ko, last}
  settings: Object.assign({ lang: 'fr', ghOwner: 'sbarbaorama', ghRepo: 'verbum-data', ghToken: '', ghPath: 'vocabolario.json', ghBasePath: 'base-vocab.json', lastSync: null }, read(K.settings, {})),
};
// Earlier versions could store a Claude API key: the app no longer uses one, so erase it.
if ('apiKey' in state.settings || 'model' in state.settings) {
  delete state.settings.apiKey; delete state.settings.model;
  write(K.settings, state.settings);
}

export function saveUser() { write(K.user, state.user); }
export function saveHidden() { write(K.hidden, state.hidden); }
export function saveProgress() { write(K.progress, state.progress); }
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

export const prog = (id, lang) => state.progress[`${id}|${lang}`] || { box: 0, due: 0, ok: 0, ko: 0 };
export const isDue = (id, lang) => { const p = prog(id, lang); return p.box > 0 && p.due <= Date.now(); };

export function record(id, lang, correct) {
  const p = { ...prog(id, lang) };
  if (correct) { p.box = Math.min(5, p.box + 1); p.ok++; }
  else { p.box = 1; p.ko++; }
  p.last = Date.now();
  p.due = Date.now() + INTERVALS[p.box] * DAY;
  state.progress[`${id}|${lang}`] = p;
  saveProgress();
}

/** Pick quiz words: due first, then new, then the weakest. */
export function pickQuiz(lang, n = 10, topic = null) {
  const pool = entries().filter(e => e[lang]?.w && (!topic || e.topic === topic));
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

export function exportAll() {
  return { app: 'vocabolario', exported: new Date().toISOString(), user: state.user, hidden: state.hidden, progress: state.progress };
}

/** Merge a remote snapshot: newest `updated` wins per word; progress keeps the most recent answer. */
export function mergeAll(remote) {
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
  saveUser(); saveHidden(); saveProgress();
}
