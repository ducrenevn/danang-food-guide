const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../pilot/navigation.js'), 'utf8');

// The browser adapter stores real history entries; rendering is isolated here.
// Browser regressions exercise the corresponding controls, dialogs and focus.
function guide(initial = '#discover') {
  const stack = [{ hash: initial, state: null }];
  let index = 0, pending = false;
  const context = vm.createContext({
    GuideCore: require('../pilot/core.js'),
    location: { hash: initial },
    S: { view: 'discover', selected: null },
    dish: id => ['mi-quang', 'banh-mi'].includes(id) ? { id } : null,
    place: id => ['co-sau', 'mi-quang-1a'].includes(id) ? { id, status: 'verified' } : null,
    eligiblePlace: row => row.status === 'verified',
    mapPosition: row => row ? { latlng: [16.06, 108.24] } : null,
    $: () => ({ open: true }),
    requestAnimationFrame() {},
    setTimeout() { return 1; }, clearTimeout() {},
  });
  context.history = {
    get state() { return stack[index].state; },
    get length() { return stack.length; },
    pushState(state, title, hash) { stack.splice(index + 1); stack.push({ state: structuredClone(state), hash }); index += 1; context.location.hash = hash; },
    replaceState(state, title, hash) { stack[index] = { state: structuredClone(state), hash }; context.location.hash = hash; },
    go(delta) { assert.ok(index + delta >= 0 && index + delta < stack.length, 'never leave owned guide history'); index += delta; context.location.hash = stack[index].hash; pending = true; },
  };
  vm.runInContext(source + '\napplyRoute = route => { currentRoute = route; S.view = route.view; S.selected = route.pin || null; detailTrail = previousDetails(route); }; focusMapPreview = () => {};', context);
  const run = code => vm.runInContext(code, context);
  run('startRoutes()');
  return {
    run, stack, context,
    hash: () => context.location.hash,
    flush() { if (pending) { pending = false; run('syncHistory()'); } },
    back() { context.history.go(-1); this.flush(); },
    forward() { context.history.go(1); this.flush(); },
    trail() { return JSON.parse(JSON.stringify(run('detailTrail'))); },
  };
}

test('nested detail visits and Show on map each have one browser step, including reload and Forward', () => {
  const app = guide();
  app.run("openDetail('dish', 'mi-quang'); openDetail('place', 'co-sau');");
  assert.equal(app.stack.length, 3);
  app.run('startRoutes()');
  assert.equal(app.stack.length, 3, 'reload does not insert history');
  assert.deepEqual(app.trail(), [{ view: 'discover', kind: 'dish', id: 'mi-quang' }]);
  app.run("showPlaceOnMap('co-sau'); openDetail('place', 'co-sau', true);");
  assert.equal(app.stack.length, 5);
  const visits = [];
  for (let i = 0; i < 4; i += 1) { app.back(); visits.push(app.hash()); }
  assert.deepEqual(visits, ['#map/pin/co-sau', '#discover/place/co-sau', '#discover/dish/mi-quang', '#discover']);
  app.forward(); app.forward();
  assert.equal(app.hash(), '#discover/place/co-sau');
  app.run('startRoutes(); previousDetail()'); app.flush();
  assert.equal(app.hash(), '#discover/dish/mi-quang');
});

test('closing map overlays reached from a dish stays on Map instead of returning to another view', () => {
  const app = guide();
  app.run("openDetail('dish', 'mi-quang'); openDetail('place', 'co-sau'); showPlaceOnMap('co-sau'); openDetail('place', 'co-sau', true); openDetail('dish', 'mi-quang', true); closeDetail();");
  app.flush();
  assert.equal(app.hash(), '#map');
  assert.equal(app.run('S.selected'), null);
  assert.deepEqual(app.trail(), []);
});

test('map-origin alternative-place navigation retains its detail path and collapse target', () => {
  const app = guide('#map');
  app.run("navigate({view:'map',pin:'mi-quang-1a'}); openDetail('place','mi-quang-1a',true); openDetail('dish','mi-quang',true); openDetail('place','co-sau',true); showPlaceOnMap('co-sau');");
  app.back();
  assert.equal(app.hash(), '#map/pin/mi-quang-1a/place/co-sau');
  app.run('previousDetail()'); app.flush();
  assert.equal(app.hash(), '#map/pin/mi-quang-1a/dish/mi-quang');
  app.run('closeDetail(true)'); app.flush();
  assert.equal(app.hash(), '#map/pin/mi-quang-1a');
  app.run('closePreview()'); app.flush();
  assert.equal(app.hash(), '#map');
});

test('direct map detail links receive a safe dismiss path once and keep it on reload', () => {
  const app = guide('#map/pin/co-sau/place/co-sau');
  assert.equal(app.stack.length, 3);
  app.run('startRoutes()');
  assert.equal(app.stack.length, 3);
  app.back(); assert.equal(app.hash(), '#map/pin/co-sau');
  app.back(); assert.equal(app.hash(), '#map');
});
