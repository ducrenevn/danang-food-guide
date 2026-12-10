const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function renderer() {
  const layers = [], active = new Set(), statuses = [];
  let listOpened = false;
  const context = vm.createContext({
    console, setTimeout, clearTimeout, tileFailed: false,
    liveMap: { hasLayer: layer => active.has(layer), removeLayer: layer => active.delete(layer) },
    $: id => id === 'map-rows' ? { parentElement: { setAttribute: () => { listOpened = true; } } } : null,
    updateMapStatus: () => statuses.push(context.tileFailed),
    L: { tileLayer() {
      const handlers = {};
      const layer = {
        redraws: 0,
        on(type, callback) { handlers[type] = callback; return this; },
        addTo() { active.add(this); return this; },
        redraw() { this.redraws++; return this; },
        emit(type) { handlers[type]?.(); },
      };
      layers.push(layer); return layer;
    } },
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../pilot/basemap.js'), 'utf8'), context);
  return { context, layers, statuses, listOpened: () => listOpened, run: code => vm.runInContext(code, context) };
}

test('a later vector fallback keeps an existing raster tile failure and the recovery list visible', () => {
  const map = renderer();
  map.run('fallback()');
  map.layers[0].emit('tileerror');
  assert.equal(map.context.tileFailed, true);
  assert.equal(map.listOpened(), true);

  map.run("fallback('Street map · OpenStreetMap')");
  // Leaflet emits load when all tile requests finish, including failed ones.
  map.layers[0].emit('load');
  assert.equal(map.layers.length, 1);
  assert.equal(map.layers[0].redraws, 0);
  assert.equal(map.context.tileFailed, true);
  assert.equal(map.statuses.at(-1), true);
});

test('an explicit retry requests the visible raster tiles again and retains a repeated failure', async () => {
  const map = renderer();
  map.run('fallback()');
  map.layers[0].emit('tileerror');
  await map.run("changeBasemap('street')");
  assert.equal(map.layers[0].redraws, 1);
  assert.equal(map.context.tileFailed, false);

  map.layers[0].emit('tileerror');
  map.run("fallback('Street map · OpenStreetMap')");
  assert.equal(map.context.tileFailed, true);
  await map.run("changeBasemap('street')");
  map.layers[0].emit('load');
  assert.equal(map.layers[0].redraws, 2);
  assert.equal(map.context.tileFailed, false);
  assert.equal(map.statuses.at(-1), false);
});
