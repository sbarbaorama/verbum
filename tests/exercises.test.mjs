import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cloze, gradeAny, gradeItalian, synQuestion, verbQuestion, falseFriendFor, splitWords } from '../js/exercises.js';
import { buildBulkPrompt, parseBulkReply } from '../js/paste.js';

const verbs = JSON.parse(readFileSync(new URL('../data/verbs.json', import.meta.url)));
const friends = JSON.parse(readFileSync(new URL('../data/false-friends.json', import.meta.url)));
const base = JSON.parse(readFileSync(new URL('../data/base-vocab.json', import.meta.url))).entries;
const first = () => 0;

const entry = (w, e, extra = {}) => ({ id: 'x', it: 'x', en: { w, s: [], a: [], e, ...extra } });

test('cloze blanks the headword, inflected too', () => {
  const c = cloze(entry('to surrender', [['The soldiers surrendered at dawn.', 'I soldati si arresero.']]), 'en', first);
  assert.deepEqual([c.before, c.answer, c.after], ['The soldiers ', 'surrendered', ' at dawn.']);
});
test('cloze handles French elision and phrases, and gives up when the word is not there', () => {
  const e = { fr: { w: "l'eau", e: [["Je bois de l'eau.", 'x']] } };
  assert.equal(cloze(e, 'fr', first).answer, 'eau');
  assert.equal(cloze(entry('to go', [['She went home.', 'x']]), 'en', first), null);
  assert.equal(cloze(entry('the art', [['An artificial lake.', 'x']]), 'en', first), null);
});
test('most base words can be used for cloze', () => {
  for (const l of ['en', 'fr', 'es']) {
    const n = base.filter(e => e[l]?.w && cloze(e, l)).length;
    assert.ok(n > base.length * 0.6, `${l}: ${n}`);
  }
});
test('gradeAny takes the best result among the accepted answers', () => {
  assert.equal(gradeAny('en', ['the choice', 'the option'], 'option').status, 'ok');
  assert.equal(gradeAny('es', ['el árbol', 'la planta'], 'arbol').status, 'acc');
  assert.equal(gradeAny('en', ['mean'], 'kind').status, 'bad');
});
test('gradeItalian accepts any listed meaning, with or without article', () => {
  assert.equal(gradeItalian(['il paesaggio'], 'paesaggio').status, 'ok');
  assert.equal(gradeItalian(['sentire, provare'], 'provare').status, 'ok');
  assert.equal(gradeItalian(['la città (grande)'], 'la citta').status, 'ok');
  assert.equal(gradeItalian(['il cane'], 'gatto').status, 'bad');
});
test('synQuestion asks for antonyms or synonyms that exist', () => {
  const q = synQuestion(entry('generous', [], { a: ['selfish'], s: ['kind'] }), 'en', first);
  assert.equal(q.kind, 'a'); assert.deepEqual(q.accept, ['selfish']);
  assert.equal(synQuestion(entry('x', [], { s: ['y'] }), 'en', first).kind, 's');
  assert.equal(synQuestion(entry('x', []), 'en', first), null);
});
test('verb questions have the right answer, with and without pronoun', () => {
  const go = verbs.en.find(v => v.v === 'go');
  assert.deepEqual(verbQuestion('en', go, first).accept, ['went']);
  const aller = verbs.fr.find(v => v.v === 'aller');
  assert.ok(verbQuestion('fr', aller, first).accept.includes('vais'));
  assert.ok(verbQuestion('fr', aller, first).accept.includes('je vais'));
  const avoir = verbs.fr.find(v => v.v === 'avoir');
  assert.ok(verbQuestion('fr', avoir, first).accept.includes("j'ai"));
  const ser = verbs.es.find(v => v.v === 'ser');
  assert.ok(verbQuestion('es', ser, first).accept.includes('yo soy'));
});
test('false friends are found from the foreign word or from the tempting Italian one', () => {
  assert.equal(falseFriendFor(friends, 'en', { it: 'la biblioteca', en: { w: 'the library' } })[0].w, 'library');
  assert.equal(falseFriendFor(friends, 'en', { it: 'la libreria', en: { w: 'the bookshop' } })[0].w, 'library');
  assert.equal(falseFriendFor(friends, 'en', { it: 'il cane', en: { w: 'the dog' } }).length, 0);
});
test('splitWords splits on lines, commas and semicolons and drops numbering and repeats', () => {
  assert.deepEqual(splitWords('1. il riciclo, i rifiuti;\n- sprecare\n\nil riciclo'), ['il riciclo', 'i rifiuti', 'sprecare']);
});
test('bulk request and reply', () => {
  assert.match(buildBulkPrompt(['il riciclo', 'sprecare']), /- il riciclo\n- sprecare/);
  const reply = '```json\n{"voci":[{"it":"sprecare","topic":"ambiente","en":{"w":"to waste","s":[],"a":["to save"],"e":[["a","b"]]},"fr":{"w":"gaspiller"},"es":{"w":"malgastar"}},{"it":"x"}]}\n```';
  const got = parseBulkReply(reply);
  assert.equal(got.length, 1); assert.equal(got[0].en.w, 'to waste');
  assert.throws(() => parseBulkReply('ciao'));
  assert.throws(() => parseBulkReply(buildBulkPrompt(['x'])));
});
