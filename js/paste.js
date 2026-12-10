// Completing a word without an API key: the app writes the request, the student pastes it
// into the Claude chat of their own subscription, and pastes the reply back here.

export function buildPrompt(italian, note = '', known = {}) {
  const given = Object.entries(known).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('; ');
  return `Sei un insegnante di lingue di un liceo linguistico italiano (classe terza, livello B1).
Scrivi la voce di dizionario in inglese (britannico), francese e spagnolo per questa parola italiana.

Parola italiana: ${italian}${note ? `\nNota: ${note}` : ''}${given ? `\nTraduzioni già scelte (mantienile, correggi solo errori di ortografia evidenti): ${given}` : ''}

Regole: ortografia e accenti perfetti; sostantivi con l'articolo determinativo; verbi all'infinito;
da 1 a 3 sinonimi e da 0 a 2 contrari per lingua ([] se non esistono);
esattamente 2 frasi d'esempio per lingua, naturali, ciascuna con la traduzione italiana.

Rispondi SOLO con un blocco di codice JSON, in questo formato:
{"it": "parola italiana", "topic": "argomento breve in italiano",
 "en": {"w": "...", "s": ["..."], "a": ["..."], "e": [["frase", "traduzione"], ["frase", "traduzione"]]},
 "fr": {"w": "...", "s": ["..."], "a": ["..."], "e": [["frase", "traduzione"], ["frase", "traduzione"]]},
 "es": {"w": "...", "s": ["..."], "a": ["..."], "e": [["frase", "traduzione"], ["frase", "traduzione"]]}}`;
}

const text = v => (typeof v === 'string' ? v.trim() : '');
const list = (v, n) => (Array.isArray(v) ? v : []).map(text).filter(Boolean).slice(0, n);

/** Reads the entry out of a pasted reply (with or without code fences and extra words around it). */
export function parseReply(reply) {
  const s = String(reply || '');
  const from = s.indexOf('{'), to = s.lastIndexOf('}');
  const wrong = 'Qui non c’è la voce. Copia da Claude tutta la risposta (il riquadro di codice) e incollala di nuovo.';
  if (from < 0 || to <= from) throw new Error(wrong);
  let d;
  try { d = JSON.parse(s.slice(from, to + 1)); } catch { throw new Error('La risposta è incompleta o modificata: copiala di nuovo per intero.'); }
  const out = { it: text(d.it), topic: text(d.topic) };
  for (const l of ['en', 'fr', 'es']) {
    const x = d[l] || {};
    out[l] = {
      w: text(x.w), s: list(x.s, 3), a: list(x.a, 2),
      e: (Array.isArray(x.e) ? x.e : []).filter(p => Array.isArray(p) && text(p[0])).map(p => [text(p[0]), text(p[1])]).slice(0, 3),
    };
  }
  // The request itself contains a JSON template: pasting it back must not fill the form with "...".
  if (!['en', 'fr', 'es'].some(l => out[l].w && out[l].w !== '...')) throw new Error(wrong);
  return out;
}
