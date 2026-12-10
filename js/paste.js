// Completing a word without an API key: the app writes the request, the student pastes it
// into the Claude chat of their own subscription, and pastes the reply back here.

const SHAPE = `{"it": "parola italiana", "topic": "argomento breve in italiano",
 "en": {"w": "...", "s": ["..."], "a": ["..."], "e": [["frase", "traduzione"], ["frase", "traduzione"]]},
 "fr": {"w": "...", "s": ["..."], "a": ["..."], "e": [["frase", "traduzione"], ["frase", "traduzione"]]},
 "es": {"w": "...", "s": ["..."], "a": ["..."], "e": [["frase", "traduzione"], ["frase", "traduzione"]]}}`;

const RULES = `Regole: ortografia e accenti perfetti; sostantivi con l'articolo determinativo; verbi all'infinito;
da 1 a 3 sinonimi e da 0 a 2 contrari per lingua ([] se non esistono);
esattamente 2 frasi d'esempio per lingua, naturali, ciascuna con la traduzione italiana.`;

/** How many words go in one request, so that Claude's reply is not cut short. */
export const BULK_MAX = 20;

export function buildBulkPrompt(words) {
  return `Sei un insegnante di lingue di un liceo linguistico italiano (classe terza, livello B1).
Scrivi le voci di dizionario in inglese (britannico), francese e spagnolo per queste parole italiane:
${words.map(w => `- ${w}`).join('\n')}

${RULES}

Rispondi SOLO con un blocco di codice JSON: {"voci": [ ... ]}, una voce per ogni parola, nello stesso ordine,
ciascuna in questo formato:
${SHAPE}`;
}

export function buildPrompt(italian, note = '', known = {}) {
  const given = Object.entries(known).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('; ');
  return `Sei un insegnante di lingue di un liceo linguistico italiano (classe terza, livello B1).
Scrivi la voce di dizionario in inglese (britannico), francese e spagnolo per questa parola italiana.

Parola italiana: ${italian}${note ? `\nNota: ${note}` : ''}${given ? `\nTraduzioni già scelte (mantienile, correggi solo errori di ortografia evidenti): ${given}` : ''}

${RULES}

Rispondi SOLO con un blocco di codice JSON, in questo formato:
${SHAPE}`;
}

const text = v => (typeof v === 'string' ? v.trim() : '');
const list = (v, n) => (Array.isArray(v) ? v : []).map(text).filter(Boolean).slice(0, n);

const WRONG = 'Qui non c’è la voce. Copia da Claude tutta la risposta (il riquadro di codice) e incollala di nuovo.';
function readJson(reply) {
  const s = String(reply || '');
  const from = s.indexOf('{'), to = s.lastIndexOf('}');
  if (from < 0 || to <= from) throw new Error(WRONG);
  try { return JSON.parse(s.slice(from, to + 1)); } catch { throw new Error('La risposta è incompleta o modificata: copiala di nuovo per intero.'); }
}

function toEntry(d) {
  const out = { it: text(d.it), topic: text(d.topic) };
  for (const l of ['en', 'fr', 'es']) {
    const x = d[l] || {};
    out[l] = {
      w: text(x.w), s: list(x.s, 3), a: list(x.a, 2),
      e: (Array.isArray(x.e) ? x.e : []).filter(p => Array.isArray(p) && text(p[0])).map(p => [text(p[0]), text(p[1])]).slice(0, 3),
    };
  }
  // The request itself contains a JSON template: pasting it back must not fill the form with "...".
  return ['en', 'fr', 'es'].some(l => out[l].w && out[l].w !== '...') ? out : null;
}

/** Reads the entry out of a pasted reply (with or without code fences and extra words around it). */
export function parseReply(reply) {
  const out = toEntry(readJson(reply));
  if (!out) throw new Error(WRONG);
  return out;
}

export function parseBulkReply(reply) {
  const d = readJson(reply);
  const out = (Array.isArray(d.voci) ? d.voci : []).map(v => v && toEntry(v)).filter(v => v && v.it);
  if (!out.length) throw new Error(WRONG);
  return out;
}
