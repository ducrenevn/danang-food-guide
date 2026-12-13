const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../pilot/core.js');

const row = (id, extra = {}) => ({ id, name: id, ...extra });
const at = (lat, lng) => ({ latlng: [lat, lng], approx: false });
const positions = { a: at(16.06, 108.22), b: at(16.07, 108.23), c: at(16.06, 108.22) };
const positionOf = r => positions[r.id] || null;

test('a dish map includes every eligible mapped branch in list order and keeps address-only rows', () => {
  const rows = ['a', 'x', 'b', 'y', 'c'].map(id => row(id));
  const model = core.dishMapModel(rows, positionOf);
  assert.equal(model.total, 5);
  assert.deepEqual(model.mapped.map(m => [m.row.id, m.number]), [['a', 1], ['b', 2], ['c', 3]]);
  assert.deepEqual(model.unmapped.map(r => r.id), ['x', 'y']);
});

test('one ordered list keeps the caller\'s sort across pins and address-only rows', () => {
  const rows = ['x', 'a', 'y', 'b', 'c'].map(id => row(id));
  const model = core.dishMapModel(rows, positionOf);
  // Display order is exactly the input order; only pin numbers come from the mapped subset.
  assert.deepEqual(model.ordered.map(item => item.row.id), ['x', 'a', 'y', 'b', 'c']);
  assert.deepEqual(model.ordered.map(item => item.number), [0, 1, 0, 2, 3]);
  assert.equal(model.ordered[0].latlng, null);
});

test('venues at one coordinate stay separate, unmoved and reachable from each other', () => {
  const model = core.dishMapModel(['a', 'b', 'c'].map(id => row(id)), positionOf);
  const [a, b, c] = model.mapped;
  assert.deepEqual(a.latlng, [16.06, 108.22]);
  assert.deepEqual(c.latlng, a.latlng, 'no offset is invented for a shared point');
  assert.deepEqual(a.sharedWith, ['c']);
  assert.deepEqual(c.sharedWith, ['a']);
  assert.deepEqual(b.sharedWith, []);
  assert.notEqual(a.number, c.number);
});

test('zero and single pin models are well formed', () => {
  assert.deepEqual(core.dishMapModel([], positionOf), { mapped: [], unmapped: [], ordered: [], total: 0 });
  const none = core.dishMapModel([row('x'), row('y')], positionOf);
  assert.equal(none.mapped.length, 0);
  assert.equal(none.unmapped.length, 2);
  const one = core.dishMapModel([row('x'), row('b')], positionOf);
  assert.deepEqual(one.mapped.map(m => m.row.id), ['b']);
  assert.equal(one.total, 2);
});

test('brand branches are never merged into a centroid: each physical branch is its own pin', () => {
  const brand = { id: 'brand', name: 'Brand' };
  const rows = [row('a', { brandGroup: brand }), row('b', { brandGroup: brand })];
  const model = core.dishMapModel(rows, positionOf);
  assert.equal(model.mapped.length, 2);
  assert.deepEqual(model.mapped.map(m => m.latlng), [positions.a.latlng, positions.b.latlng]);
});

test('an invalid position shape is treated as address-only, never guessed', () => {
  const model = core.dishMapModel([row('a')], () => ({ latlng: null }));
  assert.equal(model.mapped.length, 0);
  assert.deepEqual(model.unmapped.map(r => r.id), ['a']);
});
