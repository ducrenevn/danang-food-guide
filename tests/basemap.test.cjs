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

test('the refined Liberty style is calm, Vietnamese-first and keeps only orientation landmarks', () => {
  const map = renderer();
  const englishFirst = ['case', ['has', 'name:nonlatin'], ['concat', ['get', 'name:latin']], ['coalesce', ['get', 'name_en'], ['get', 'name']]];
  const sym = (id, layer, extra = {}) => ({ id, type: 'symbol', source: 'openmaptiles', 'source-layer': layer, layout: { 'text-field': englishFirst, ...(extra.layout || {}) }, paint: {}, ...extra.top });
  const line = (id, color) => ({ id, type: 'line', source: 'openmaptiles', 'source-layer': 'transportation', paint: { 'line-color': color } });
  const style = { version: 8, sources: {}, layers: [
    { id: 'background', type: 'background', paint: { 'background-color': '#f8f4f0' } },
    { id: 'natural_earth', type: 'raster', source: 'ne2', paint: {} },
    { id: 'water', type: 'fill', source: 'openmaptiles', 'source-layer': 'water', paint: { 'fill-color': 'rgb(158,189,255)' } },
    { id: 'park', type: 'fill', source: 'openmaptiles', 'source-layer': 'park', paint: { 'fill-color': '#d8e8c8', 'fill-outline-color': 'rgba(95,208,100,1)' } },
    { id: 'landcover_sand', type: 'fill', source: 'openmaptiles', 'source-layer': 'landcover', paint: { 'fill-color': 'yellow' } },
    line('road_trunk_primary', '#fea'), line('road_trunk_primary_casing', '#e9ac77'),
    line('road_minor', '#fff'), line('road_service_track', '#fff'), line('road_path_pedestrian', '#f00'),
    line('road_major_rail', '#999'), line('tunnel_transit_rail', '#999'), sym('road_one_way_arrow', 'transportation'),
    { id: 'building-3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', paint: {} },
    { id: 'boundary_2', type: 'line', source: 'openmaptiles', 'source-layer': 'boundary', paint: {} },
    sym('waterway_line_label', 'waterway'), sym('water_name_point_label', 'water_name'),
    sym('poi_r7', 'poi', { layout: { 'icon-image': 'x' } }), sym('poi_r20', 'poi'), sym('housenumber', 'housenumber'),
    sym('highway-shield-non-us', 'transportation_name'),
    sym('highway-name-major', 'transportation_name'), sym('highway-name-minor', 'transportation_name'),
    sym('label_other', 'place'), sym('label_city', 'place', { layout: { 'icon-image': 'circle_11_black' } }),
  ] };
  const run = code => JSON.parse(JSON.stringify(map.run(code))); // detach values from the vm realm
  const refined = run('simplifyStyle(' + JSON.stringify(style) + ", 'liberty')");
  const ids = refined.layers.map(layer => layer.id);
  // Clutter is gone: rail, one-way arrows, shields, 3D buildings, boundaries, the global raster and commercial POIs.
  for (const gone of ['natural_earth', 'road_major_rail', 'tunnel_transit_rail', 'road_one_way_arrow', 'building-3d', 'boundary_2', 'highway-shield-non-us', 'poi_r7', 'poi_r20', 'housenumber'])
    assert.equal(ids.includes(gone), false, gone);
  // Required geography and hierarchy stay.
  for (const kept of ['background', 'water', 'park', 'landcover_sand', 'road_trunk_primary', 'road_minor', 'highway-name-major', 'label_other', 'label_city', 'water_name_point_label'])
    assert.equal(ids.includes(kept), true, kept);
  const byId = id => refined.layers.find(layer => layer.id === id);
  const palette = run('MAP_PALETTE');
  assert.equal(byId('water').paint['fill-color'], palette.water);
  assert.equal(byId('road_trunk_primary').paint['line-color'], palette.roadMajor);
  assert.notEqual(byId('road_trunk_primary').paint['line-color'], byId('road_minor').paint['line-color']);
  assert.equal(byId('park').paint['fill-outline-color'], palette.park);
  // Paths and service roads only appear when zoomed in.
  assert.ok(byId('road_path_pedestrian').minzoom >= 16);
  assert.ok(byId('road_service_track').minzoom >= 15);
  assert.ok(byId('highway-name-minor').minzoom >= 16);
  // Labels prefer Vietnamese; no English-first expression survives and no icon sprites are needed.
  assert.equal(JSON.stringify(refined).includes('name_en'), false);
  for (const layer of refined.layers.filter(l => l.type === 'symbol')) {
    assert.deepEqual(layer.layout['text-field'], ['coalesce', ['get', 'name:vi'], ['get', 'name']], layer.id);
    assert.equal(layer.layout['icon-image'], undefined, layer.id);
  }
  // A small allowlist of landmarks (including markets) replaces the generic POI layers.
  const landmarks = byId('landmarks');
  assert.ok(landmarks && landmarks.minzoom >= 14);
  const filter = JSON.stringify(landmarks.filter);
  assert.match(filter, /place_of_worship/); assert.match(filter, /marketplace/);
  assert.doesNotMatch(filter, /restaurant|cafe|hotel|shop"\]/);
  // Other basemap choices are unchanged.
  assert.ok(run('simplifyStyle(' + JSON.stringify(style) + ", 'positron')").layers.every(layer => layer.id !== 'landmarks'));
  // Colour contrast of labels on the land colour stays at or above WCAG AA for normal text.
  const lum = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
  assert.ok(ratio(palette.label, palette.land) >= 7);
  assert.ok(ratio(palette.labelMuted, palette.land) >= 4.5);
  assert.ok(ratio(palette.roadLabel, palette.roadMinor) >= 4.5);
  assert.ok(ratio(palette.waterLabel, palette.water) >= 3, 'water labels are large italic text');
});
