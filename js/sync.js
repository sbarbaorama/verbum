// Sync with a PRIVATE GitHub repository through the GitHub REST "contents" API.
// Needs a fine-grained personal access token limited to that one repo, permission "Contents: read and write".
import { state, saveSettings, exportAll, mergeAll, setBase, isDirty, markClean, markDirty } from './store.js';

const API = 'https://api.github.com';

function cfg() {
  const { ghOwner, ghRepo, ghToken } = state.settings;
  if (!ghOwner || !ghRepo || !ghToken) throw new Error('Completa utente, repository e token GitHub in Impostazioni.');
  return state.settings;
}
const headers = token => ({ Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' });
const url = (s, path) => `${API}/repos/${encodeURIComponent(s.ghOwner)}/${encodeURIComponent(s.ghRepo)}/contents/${path.split('/').map(encodeURIComponent).join('/')}`;

// UTF-8 safe base64
const toB64 = str => { const bytes = new TextEncoder().encode(str); let bin = ''; for (const b of bytes) bin += String.fromCharCode(b); return btoa(bin); };
const fromB64 = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\n/g, '')), c => c.charCodeAt(0)));

async function getFile(s, path) {
  const r = await fetch(url(s, path), { headers: headers(s.ghToken), cache: 'no-store' });
  if (r.status === 404) return null;
  if (r.status === 401) throw new Error('Token GitHub non valido o scaduto.');
  if (r.status === 403) throw new Error('Il token non ha accesso a questo repository.');
  if (!r.ok) throw new Error(`GitHub ha risposto ${r.status}.`);
  const j = await r.json();
  if (j.content) return { sha: j.sha, text: fromB64(j.content) };
  // Files over 1 MB come without content: fetch the raw bytes separately.
  const raw = await fetch(url(s, path), { headers: { ...headers(s.ghToken), Accept: 'application/vnd.github.raw' }, cache: 'no-store' });
  if (!raw.ok) throw new Error(`GitHub ha risposto ${raw.status}.`);
  return { sha: j.sha, text: await raw.text() };
}

async function putFile(s, path, text, sha, message) {
  const r = await fetch(url(s, path), {
    method: 'PUT', headers: { ...headers(s.ghToken), 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, content: toB64(text), ...(sha ? { sha } : {}) }),
  });
  if (r.status === 409 || r.status === 422) throw new Error('Il file su GitHub è cambiato nel frattempo: riprova la sincronizzazione.');
  if (!r.ok) throw new Error(`Salvataggio su GitHub non riuscito (${r.status}).`);
}

/** Pull, merge, push: the phone and the repo end up with the same data. */
export async function syncNow() {
  if (!navigator.onLine) throw new Error('Sei offline: la sincronizzazione riprenderà con la connessione.');
  const s = cfg();
  const remote = await getFile(s, s.ghPath);
  const theirs = remote && JSON.parse(remote.text);
  if (theirs) mergeAll(theirs, { silent: true });
  const mine = exportAll();
  // Changes made while uploading mark the data dirty again and go with the next round.
  const wasDirty = isDirty(); markClean();
  const same = theirs && JSON.stringify({ ...theirs, exported: '' }) === JSON.stringify({ ...mine, exported: '' });
  if (!same) {
    try { await putFile(s, s.ghPath, JSON.stringify(mine, null, 1), remote?.sha, `Sincronizzazione ${new Date().toLocaleString('it-IT')}`); }
    catch (err) { if (wasDirty) markDirty(); throw err; }
  }
  state.settings.lastSync = Date.now(); state.settings.syncError = ''; saveSettings();
  return { words: state.user.filter(e => !e.deleted).length };
}

/* ── automatic sync ─────────────────────────────────────────── */
let running = false, timer = 0;
/** Syncs quietly when it is switched on and a token is set. onlyIfDirty: skip when there is nothing to send. */
export async function autoSync(onlyIfDirty = false) {
  const s = state.settings;
  if (!s.autoSync || !s.ghToken || !s.ghOwner || !s.ghRepo || !navigator.onLine || running) return;
  if (onlyIfDirty && !isDirty()) return;
  running = true; clearTimeout(timer);
  try { await syncNow(); }
  catch (err) { s.syncError = err.message; saveSettings(); }
  finally { running = false; }
}
/** After a change, waits for the student to pause before syncing. */
export function scheduleSync() { clearTimeout(timer); timer = setTimeout(() => autoSync(true), 20000); }

/** Replace the base vocabulary with the one kept in the private repo (if present). */
export async function pullBase() {
  const s = cfg();
  const f = await getFile(s, s.ghBasePath);
  if (!f) throw new Error(`Nel repository non c'è ${s.ghBasePath}.`);
  const data = JSON.parse(f.text);
  if (!Array.isArray(data.entries)) throw new Error('Il file del vocabolario base non ha il formato atteso.');
  await setBase(data.entries, data.version || `repo-${Date.now()}`, true);
  return data.entries.length;
}

/** Copy the bundled base vocabulary into the private repo, so it can be edited and updated there. */
export async function pushBase() {
  const s = cfg();
  const f = await getFile(s, s.ghBasePath);
  // One entry per line: small file, still easy to edit by hand on GitHub.
  const text = `{"version":${JSON.stringify(state.baseVersion)},"entries":[\n${state.base.map(e => JSON.stringify(e)).join(',\n')}\n]}\n`;
  await putFile(s, s.ghBasePath, text, f?.sha, 'Vocabolario base');
}
