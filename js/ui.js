// Shared bits of the interface: helpers, toast, speech, the current language, the "ask Claude" steps.
import { state, LANGS, SPEECH } from './store.js';
import { norm } from './grade.js';

export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const icon = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const ramp = (box, big = false) => `<span class="ramp${big ? ' big' : ''}" role="img" aria-label="Memoria ${box} su 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= box ? 'on' : ''}"></i>`).join('')}</span>`;
export const fold = s => norm(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// app.lang is the open thumb-index tab; app.js fills in the two functions.
export const app = { lang: LANGS.includes(state.settings.lang) ? state.settings.lang : 'fr', updateHead() {}, route() {} };

// Verb tables and false friends, loaded once at start.
export const extra = { verbs: { en: [], fr: [], es: [] }, friends: { en: [], fr: [], es: [] } };
export async function loadExtra() {
  const get = async f => (await fetch(f)).json();
  [extra.verbs, extra.friends] = await Promise.all([get('data/verbs.json'), get('data/false-friends.json')]);
}

export function toast(msg, ms = 2800, action = null) {
  const t = $('#toast'), b = $('#toast-act');
  $('#toast-msg').textContent = msg;
  b.hidden = !action;
  if (action) { b.textContent = action.label; b.onclick = () => { t.classList.remove('show'); action.run(); }; }
  t.classList.add('show');
  clearTimeout(toast.t); if (ms) toast.t = setTimeout(() => t.classList.remove('show'), ms);
}

const voiceFor = l => speechSynthesis.getVoices().find(v => v.lang?.toLowerCase().startsWith(SPEECH[l].slice(0, 2)));
export function speak(text, l = app.lang) {
  if (!('speechSynthesis' in window)) { toast('Il telefono non supporta la lettura ad alta voce.'); return false; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = SPEECH[l];
  const v = voiceFor(l);
  if (v) u.voice = v;
  u.rate = 0.9;
  speechSynthesis.speak(u);
  return true;
}
export const hasVoice = l => 'speechSynthesis' in window && !!voiceFor(l);
if (typeof window !== 'undefined' && 'speechSynthesis' in window) speechSynthesis.getVoices();

/* ── the three steps through the Claude chat ─────────────────── */
export const claudeSteps = () => `
  <ol class="steps">
    <li><button type="button" class="btn primary block" data-claude="copy">Copia richiesta</button></li>
    <li><a class="btn block" href="https://claude.ai/new" target="_blank" rel="noopener">Apri Claude</a><small>Incolla la richiesta, invia e copia la risposta.</small></li>
    <li><button type="button" class="btn block" data-claude="paste">Incolla risposta</button></li>
  </ol>
  <label class="field" data-claude="box" hidden><span data-claude="lab"></span><textarea data-claude="text" autocapitalize="off" spellcheck="false"></textarea></label>
  <div data-claude="msg" aria-live="polite"></div>`;

/**
 * request(): the text to copy, or null to stop. read(reply): uses the pasted reply and returns the
 * message to show; throws an Error with a readable message when the reply is not usable.
 */
export function wireClaude(root, { request, read }) {
  const el = name => root.querySelector(`[data-claude="${name}"]`);
  const say = (msg, kind = 'ok') => { el('msg').innerHTML = msg ? `<p class="note ${kind}">${esc(msg)}</p>` : ''; };
  let pasting = false;
  // Fallback box, for browsers that do not let the app read or write the clipboard.
  const box = (label, value) => {
    el('box').hidden = false; el('lab').textContent = label;
    const t = el('text'); t.value = value; t.focus(); if (value) t.select();
  };
  const use = reply => {
    try { const msg = read(reply); if (el('box')) { el('box').hidden = true; say(msg); } }
    catch (err) { say(err.message, 'err'); }
  };
  el('copy').onclick = async () => {
    const text = request();
    if (!text) return;
    pasting = false;
    try { await navigator.clipboard.writeText(text); el('box').hidden = true; say('Richiesta copiata. Ora apri Claude e incollala.'); }
    catch { box('Richiesta da copiare', text); say('Copia il testo qui sopra e incollalo in Claude.'); }
  };
  el('paste').onclick = async () => {
    let reply = '';
    try { reply = await navigator.clipboard.readText(); } catch { reply = ''; }
    if (reply.includes('{')) { use(reply); return; }
    pasting = true;
    box('Incolla qui la risposta di Claude', '');
    say('');
  };
  el('text').addEventListener('input', ev => {
    ev.stopPropagation();
    if (pasting && ev.target.value.includes('}')) use(ev.target.value);
  });
}
