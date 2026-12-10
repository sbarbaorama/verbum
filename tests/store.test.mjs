import test from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
globalThis.self = globalThis;
const S = await import('../js/store.js');

const entry = (id, it, en) => ({ id, it, topic: 't', en: { w: en, s: [], a: [], e: [] }, fr: { w: '' }, es: { w: '' } });
S.state.base = [entry('b-casa', 'la casa', 'the house'), entry('b-cane', 'il cane', 'the dog'), entry('b-andare', 'andare', 'to go')];

test('record counts accent mistakes apart and fills the day', () => {
  S.record('b-casa', 'en', 'acc');
  S.record('b-casa', 'en', 'bad');
  S.record('b-cane', 'en', 'ok');
  const p = S.prog('b-casa', 'en');
  assert.equal(p.ko, 2); assert.equal(p.acc, 1); assert.equal(p.box, 1);
  assert.equal(S.todayCount(), 3);
});

test('mistakes lists the worst words first', () => {
  const m = S.mistakes('en');
  assert.deepEqual(m.map(x => x.entry.id), ['b-casa']);
});

test('streak counts consecutive days that reached the goal; today may still be open', () => {
  const day = n => S.dayKey(Date.now() - n * 86400000);
  S.state.settings.goal = 5;
  S.state.days = { [day(0)]: 2, [day(1)]: 5, [day(2)]: 8, [day(4)]: 9 };
  assert.equal(S.streak(), 2);
  S.state.days[day(0)] = 5;
  assert.equal(S.streak(), 3);
});

test('findByItalian ignores article, case and accents', () => {
  assert.equal(S.findByItalian('Casa')?.id, 'b-casa');
  assert.equal(S.findByItalian('il cane')?.id, 'b-cane');
  assert.equal(S.findByItalian('gatto'), null);
});

test('lists: create, add, remove, delete', () => {
  const l = S.saveList({ name: 'Verifica', date: '', ids: [] });
  S.addToList(l.id, ['b-casa', 'b-cane', 'b-casa']);
  assert.deepEqual(S.getList(l.id).ids, ['b-casa', 'b-cane']);
  S.removeFromList(l.id, 'b-casa');
  assert.deepEqual(S.getList(l.id).ids, ['b-cane']);
  assert.equal(S.lists().length, 1);
  S.deleteList(l.id);
  assert.equal(S.lists().length, 0);
});

test('merge keeps the newest list and flag and the larger day count', () => {
  const l = S.saveList({ name: 'A', date: '', ids: [] });
  S.setFlag('b-casa', 'sbagliato');
  const today = S.dayKey();
  S.state.days = { [today]: 3 };
  S.mergeAll({ app: 'vocabolario', user: [], hidden: [], progress: {},
    lists: [{ ...l, name: 'B', updated: l.updated + 1000 }],
    flags: { 'b-casa': { on: false, note: '', updated: Date.now() + 1000 } },
    days: { [today]: 7 } });
  assert.equal(S.getList(l.id).name, 'B');
  assert.equal(S.flagOf('b-casa'), null);
  assert.equal(S.state.days[today], 7);
});

test('pickQuiz can be limited to a list and filtered', () => {
  const got = S.pickQuiz('en', 10, { ids: ['b-cane', 'b-andare'], filter: e => e.id !== 'b-andare' });
  assert.deepEqual(got.map(e => e.id), ['b-cane']);
});
