// The exercises: how a question is built from an entry and how its answer is judged. No DOM here.
import { grade, norm, splitArticle, bare } from './grade.js';

const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const plain = s => bare(norm(s));

/* ── complete the sentence ───────────────────────────────────── */
function findWord(sentence, lang, word) {
  let core = splitArticle(lang, norm(word.replace(/\(.*?\)/g, ''))).core;
  if (!core) return null;
  const exact = new RegExp(`(?<![\\p{L}\\p{M}])${escRe(core)}(?![\\p{L}\\p{M}])`, 'iu');
  let m = sentence.normalize('NFC').match(exact);
  if (!m && !core.includes(' ')) {
    // inflected forms: same stem, similar length ("surrender" -> "surrendered")
    if (lang === 'es') core = core.replace(/([aei]r)se$/, '$1');
    const stem = core.slice(0, Math.max(4, core.length - 2));
    if (stem.length >= 4) {
      const re = new RegExp(`(?<![\\p{L}\\p{M}])${escRe(stem)}\\p{L}{0,${core.length - stem.length + 3}}(?![\\p{L}\\p{M}])`, 'iu');
      m = sentence.normalize('NFC').match(re);
    }
  }
  return m ? { index: m.index, text: m[0] } : null;
}

/** An example sentence with the word taken out, or null if no example contains it. */
export function cloze(entry, lang, rnd = Math.random) {
  const d = entry[lang];
  if (!d?.w) return null;
  const found = [];
  for (const [sentence, tr] of d.e || []) {
    const hit = findWord(sentence, lang, d.w);
    if (!hit) continue;
    const s = sentence.normalize('NFC');
    found.push({ before: s.slice(0, hit.index), answer: hit.text, after: s.slice(hit.index + hit.text.length), tr });
  }
  return found.length ? pick(found, rnd) : null;
}

/* ── grading helpers ─────────────────────────────────────────── */
const RANK = { ok: 2, acc: 1, bad: 0 };
/** The best result among several accepted answers, with the one it matched. */
export function gradeAny(lang, accept, answer) {
  let best = null;
  for (const expected of accept) {
    const r = { ...grade(lang, expected, answer), expected };
    if (!best || RANK[r.status] > RANK[best.status]) best = r;
    if (best.status === 'ok') break;
  }
  return best;
}

const IT_ARTICLE = /^(il|lo|la|i|gli|le|un|uno|una) |^(l|un)'/;
/** Italian is the student's own language: article and accents are not graded. */
export function gradeItalian(accept, answer) {
  const forms = s => String(s).replace(/\(.*?\)/g, ' ').split(/[,;/]/).map(x => plain(x).replace(IT_ARTICLE, '')).filter(Boolean);
  const got = plain(answer).replace(IT_ARTICLE, '');
  return { status: got && accept.some(a => forms(a).includes(got)) ? 'ok' : 'bad' };
}

/* ── synonyms and antonyms ───────────────────────────────────── */
export function synQuestion(entry, lang, rnd = Math.random) {
  const d = entry[lang] || {};
  const kinds = ['a', 's'].filter(k => d[k]?.length);
  if (!kinds.length) return null;
  const kind = pick(kinds, rnd);
  return { kind, word: d.w, accept: d[kind] };
}

/* ── verbs ───────────────────────────────────────────────────── */
const PERSONS = { fr: ['je', 'tu', 'il / elle', 'nous', 'vous', 'ils / elles'], es: ['yo', 'tú', 'él / ella', 'nosotros', 'vosotros', 'ellos / ellas'] };
const PRONOUNS = {
  fr: [['je'], ['tu'], ['il', 'elle', 'on'], ['nous'], ['vous'], ['ils', 'elles']],
  es: [['yo'], ['tú'], ['él', 'ella', 'usted'], ['nosotros', 'nosotras'], ['vosotros', 'vosotras'], ['ellos', 'ellas', 'ustedes']],
};
const TENSES = {
  en: [['past', 'past simple'], ['pp', 'participio passato']],
  fr: [['pres', 'présent'], ['pp', 'participe passé']],
  es: [['pres', 'presente'], ['past', 'pretérito indefinido']],
};

export function verbQuestion(lang, verb, rnd = Math.random) {
  const [key, tense] = pick(TENSES[lang], rnd);
  const q = { verb: verb.v, it: verb.it, tense, person: '' };
  const forms = verb[key];
  if (!Array.isArray(forms)) {
    const accept = forms.split('/');
    return { ...q, accept, show: forms.replace('/', ' / ') };
  }
  const i = Math.floor(rnd() * 6), form = forms[i];
  const accept = [form, ...PRONOUNS[lang][i].map(p => `${p} ${form}`)];
  if (lang === 'fr' && i === 0 && /^[aeiouhéèê]/i.test(form)) accept.push(`j'${form}`);
  return { ...q, person: PERSONS[lang][i], accept, show: form };
}

/* ── false friends ───────────────────────────────────────────── */
export function falseFriendFor(friends, lang, entry) {
  const d = entry[lang] || {};
  const words = [d.w, ...(d.s || [])].filter(Boolean).map(w => splitArticle(lang, norm(w)).core);
  const it = plain(entry.it).replace(IT_ARTICLE, '');
  return (friends?.[lang] || []).filter(f => words.includes(norm(f.w)) || it === plain(f.it));
}

/* ── many words at once ──────────────────────────────────────── */
export function splitWords(text) {
  const words = String(text || '').split(/[\n,;]+/).map(w => w.replace(/^\s*(\d+[.)]|[-•*])\s*/, '').trim()).filter(Boolean);
  return [...new Map(words.map(w => [w.toLowerCase(), w])).values()];
}
