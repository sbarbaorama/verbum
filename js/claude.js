// Builds a full entry (translations, synonyms, antonyms, examples) for a word the student adds,
// using the Claude API with the student's own key. The key is stored only on this phone.
import { state } from './store.js';

const SDK_URL = 'https://esm.sh/@anthropic-ai/sdk@latest';

const langSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['w', 's', 'a', 'e'],
  properties: {
    w: { type: 'string', description: 'The translation, nouns with their definite article (e.g. "le paysage", "el paisaje", "the landscape").' },
    s: { type: 'array', items: { type: 'string' }, description: '1 to 3 synonyms in the same language, same article rule.' },
    a: { type: 'array', items: { type: 'string' }, description: '0 to 2 antonyms; empty when none exists.' },
    e: {
      type: 'array', description: 'Exactly 2 example sentences, B1 level.',
      items: { type: 'array', items: { type: 'string' }, description: '[sentence in the target language, Italian translation]' },
    },
  },
};

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['it', 'topic', 'en', 'fr', 'es'],
  properties: {
    it: { type: 'string', description: 'The Italian word, normalised (nouns with article, verbs in the infinitive).' },
    topic: { type: 'string', description: 'One short Italian topic label, e.g. "ambiente", "lavoro", "emozioni".' },
    en: langSchema, fr: langSchema, es: langSchema,
  },
};

const SYSTEM = `Sei un insegnante di lingue di un liceo linguistico italiano (classe terza, livello B1).
Per la parola italiana data, scrivi la voce di dizionario in inglese (britannico), francese e spagnolo.
Regole: ortografia e accenti perfetti; sostantivi con l'articolo determinativo (in francese usa l' davanti a vocale e indica il genere scegliendo l'articolo giusto, in spagnolo el/la/los/las); verbi all'infinito;
sinonimi e contrari realmente usati e dello stesso registro; frasi d'esempio naturali, adatte a uno studente di 16-17 anni, ciascuna con la traduzione italiana.
Se la parola italiana ha più significati e l'utente ha dato una nota, segui la nota; altrimenti usa il significato più comune a scuola.`;

let clientPromise;
async function client() {
  if (!state.settings.apiKey) throw new Error('Inserisci la chiave API di Anthropic in Impostazioni.');
  if (!clientPromise) {
    clientPromise = import(SDK_URL).then(m => m.default);
  }
  const Anthropic = await clientPromise;
  return new Anthropic({ apiKey: state.settings.apiKey, dangerouslyAllowBrowser: true });
}

/**
 * @param {string} italian  the Italian word
 * @param {string} note     optional hint (meaning, context)
 * @param {object} known    optional translations the student already typed {en, fr, es}
 */
export async function generateEntry(italian, note = '', known = {}) {
  if (!navigator.onLine) throw new Error('Serve una connessione a internet per generare la voce.');
  const anthropic = await client();
  const given = Object.entries(known).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('; ');
  const prompt = `Parola italiana: ${italian}` +
    (note ? `\nNota dello studente: ${note}` : '') +
    (given ? `\nTraduzioni già scelte dallo studente (mantienile, correggi solo errori di ortografia evidenti): ${given}` : '');

  let res;
  try {
    res = await anthropic.beta.messages.create({
      model: state.settings.model || 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{ role: 'user', content: prompt }],
    });
  } catch (err) {
    const status = err?.status;
    if (status === 401) throw new Error('Chiave API non valida: controllala in Impostazioni.');
    if (status === 429) throw new Error('Troppe richieste in poco tempo: riprova tra un minuto.');
    if (status === 529 || status >= 500) throw new Error('Il servizio Claude è momentaneamente occupato: riprova tra poco.');
    throw new Error(`Generazione non riuscita: ${err?.message || err}`);
  }

  if (res.stop_reason === 'refusal') throw new Error('Claude non ha generato questa voce. Prova a riformulare la parola o la nota.');
  if (res.stop_reason === 'max_tokens') throw new Error('Risposta incompleta: riprova.');
  const text = res.content.filter(b => b.type === 'text').map(b => b.text).join('');
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('Risposta non leggibile: riprova.'); }
  for (const l of ['en', 'fr', 'es']) {
    const x = data[l];
    x.s = (x.s || []).slice(0, 3);
    x.a = (x.a || []).slice(0, 2);
    x.e = (x.e || []).filter(p => Array.isArray(p) && p.length >= 2).slice(0, 3);
  }
  return data;
}
