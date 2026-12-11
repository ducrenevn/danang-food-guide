const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../pilot/core.js');
const fs = require('node:fs');
const path = require('node:path');

test('accent-insensitive multiword matching supports Vietnamese and English', () => {
  assert.equal(core.matches('banh mi', ['Bánh mì', 'Vietnamese baguette']), true);
  assert.equal(core.matches('da nang', ['Đà Nẵng']), true);
  assert.equal(core.matches('rice grill', ['Grilled pork with rice noodles']), true);
  assert.equal(core.matches('coffee', ['Cơm gà']), false);
  assert.equal(core.matches('verified', ['Mì Quảng', 'noodles']), false);
});
test('historical links remain valid without accepting arbitrary route views', () => {
  assert.deepEqual(core.parseRoute('#dish/banh-mi'), { view: 'discover', kind: 'dish', id: 'banh-mi' });
  assert.deepEqual(core.parseRoute('#map/pin/ba-duong/place/ba-duong'), { view: 'map', pin: 'ba-duong', kind: 'place', id: 'ba-duong' });
  assert.deepEqual(core.parseRoute('#places'), { view: 'library' });
  assert.equal(core.routeHash({ view: 'library', kind: 'place', id: 'ba-duong' }), '#places/place/ba-duong');
  assert.deepEqual(core.parseRoute('#hotel/private-data'), { view: 'discover' });
});
test('an exact dish search requires a real dish-place association', () => {
  const read = name => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/accepted-20261210/' + name + '.json')));
  const dishes = read('dishes'), places = read('places'), joins = read('dish-places');
  const results = places.filter(p => p.status === 'verified' && core.matchesPlace('banh mi', p, dishes, joins));
  assert.equal(results.length, 4);
  assert.equal(results.some(p => ['co-sau', 'que-xua'].includes(p.id)), false);
});
test('URLs, corrupt saved data and implausible coordinates fail safely', () => {
  assert.equal(core.safeUrl('javascript:alert(1)'), null);
  assert.equal(core.safeUrl('https://user:pass@example.com/'), null);
  assert.equal(core.safeUrl('https://example.com/'), 'https://example.com/');
  assert.deepEqual(core.savedKeys('{oops'), []);
  assert.deepEqual(core.savedKeys('["dish:banh-mi","hotel:private","place:ba-duong",42]'), ['dish:banh-mi', 'place:ba-duong']);
  assert.equal(core.coordinates({ lat: '16.05', lng: 108.2 }), false);
  assert.equal(core.distance({ lat: 16.05, lng: 108.2 }, { lat: 16.05, lng: 108.2 }), 0);
  assert.equal(core.distance({ lat: 0, lng: 0 }, { lat: 16.05, lng: 108.2 }), null);
});
test('unknown price stays unknown; owner estimates stay explicitly approximate', () => {
  assert.equal(core.priceLabel({}), '');
  assert.equal(core.priceLabel({ priceEstimateVnd: { min: 25000, max: 25000 } }), 'About ₫25k');
  assert.equal(core.priceLabel({ priceEstimateVnd: { min: 100000, max: 200000 } }), 'About ₫100k–200k');
});
test('public place data has coordinate provenance and the preview excludes draft candidates', () => {
  const places = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/places.json')));
  const visible = places.filter(p => p.status === 'verified');
  assert.ok(visible.length >= 20);
  visible.filter(p => p.coordinates).forEach(p => assert.ok(p.coordinateSource?.url && p.coordinateSource?.checkedAt, p.id));
  const original = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/accepted-20261210/places.json')));
  assert.equal(original.find(p => p.id === 'bo-ne-lan-huong').status, 'draft');
  assert.equal(places.find(p => p.id === 'bo-ne-lan-huong').status, 'verified');
  assert.equal(places.find(p => p.id === 'ba-thuong').mealTimes.includes('lunch'), false);
  assert.equal(places.find(p => p.id === 'banh-beo-banh-dap').mealTimes.includes('lunch'), false);
});
