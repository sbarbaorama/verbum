// Grading typed answers. Accent-only mistakes are wrong, but reported separately ("blue pen").

const ARTICLES = {
  en: ['the', 'a', 'an', 'to'],
  fr: ["l'", 'le', 'la', 'les', 'un', 'une', 'des', 'se', "s'"],
  es: ['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas'],
};

export const norm = s => (s || '').normalize('NFC').toLowerCase()
  .replace(/[’`´]/g, "'").replace(/[¿¡!?.,;:"«»]/g, '').replace(/\s+/g, ' ').replace(/\s*'\s*/g, "'").trim();
export const bare = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae');

/** Split a leading article: "le paysage" -> {art:"le", core:"paysage"}; "l'eau" -> {art:"l'", core:"eau"} */
export function splitArticle(lang, s) {
  for (const a of ARTICLES[lang] || []) {
    if (a.endsWith("'")) { if (s.startsWith(a)) return { art: a, core: s.slice(a.length) }; }
    else if (s.startsWith(a + ' ')) return { art: a, core: s.slice(a.length + 1) };
  }
  return { art: '', core: s };
}

/**
 * @returns {{status:'ok'|'acc'|'bad', note?:string, marks?:number[]}}
 *  marks = character indexes in the expected word whose accent was wrong (for the blue underline)
 */
export function grade(lang, expected, answer, synonyms = []) {
  const exp = norm(expected), ans = norm(answer);
  if (!ans) return { status: 'bad', note: 'Nessuna risposta.' };
  if (ans === exp) return { status: 'ok' };

  const E = splitArticle(lang, exp), A = splitArticle(lang, ans);
  if (A.core === E.core) {
    if (!A.art) return { status: 'ok', note: `Giusto. Forma completa: ${expected}.` };
    return { status: 'bad', note: `Articolo sbagliato: si dice ${expected}.` };
  }
  if (bare(A.core) === bare(E.core) && (!A.art || bare(A.art) === bare(E.art))) {
    return { status: 'acc', note: 'La parola è giusta, ma l’accento no.', marks: accentMarks(exp, ans) };
  }
  for (const syn of synonyms) {
    const S = splitArticle(lang, norm(syn));
    if (S.core && A.core === S.core) return { status: 'ok', note: `Giusto, è un sinonimo. La parola della voce è ${expected}.` };
  }
  return { status: 'bad', marks: [] };
}

/** Indexes in `exp` where the answer has the same base letter but a different accent. */
function accentMarks(exp, ans) {
  const e = [...exp], a = [...splitArticle('x', ans).core];
  const out = [];
  // align from the end so a missing article does not shift positions
  for (let i = 1; i <= Math.min(e.length, a.length); i++) {
    const ce = e[e.length - i], ca = a[a.length - i];
    if (ce !== ca && bare(ce) === bare(ca)) out.push(e.length - i);
  }
  return out;
}

export const SPECIAL = {
  en: [],
  fr: ['é', 'è', 'ê', 'à', 'â', 'ç', 'î', 'ï', 'ô', 'û', 'ù', 'ë', 'œ'],
  es: ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', '¿', '¡'],
};
