const { test, expect } = require('@playwright/test');

// Dish-scoped map inside Where to eat. Real catalogue; tiles and the vector
// provider are stubbed so the suite is deterministic and offline-safe.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
// Stand-in for the MapLibre bridge: a Leaflet layer that counts adds/removes and
// lets a test decide when the "style" has loaded or errored.
const BRIDGE = `(function(){
  window.__vec={created:0,added:0,removed:0,layers:[]};
  L.maplibreGL=function(opts){
    const handlers={};
    const gl={once(t,f){(handlers[t]=handlers[t]||[]).push(f)},on(t,f){(handlers[t]=handlers[t]||[]).push(f)},loaded(){return false}};
    const Layer=L.Layer.extend({
      onAdd(map){window.__vec.added++;this._c=L.DomUtil.create('div','leaflet-maplibre-gl-layer');this._c.innerHTML='<canvas class="maplibregl-canvas"></canvas>';map.getPane('tilePane').appendChild(this._c)},
      onRemove(){window.__vec.removed++;if(this._c)this._c.remove()},
      getMaplibreMap(){return gl}
    });
    const layer=new Layer(opts);
    window.__vec.created++;
    window.__vec.layers.push({emit:t=>(handlers[t]||[]).slice().forEach(f=>f())});
    return layer;
  };
})();`;
const STYLE = { version: 8, sources: {}, layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#f4f1e8' } }] };

async function prepare(page, options = {}) {
  const log = { tiles: 0, leaflet: 0, vectorScripts: 0, styles: 0 };
  await page.addInitScript(() => {
    // A usable WebGL2 answer so the vector path is attempted; the stubbed bridge never draws.
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return type === 'webgl2' ? { getExtension() { return null; } } : original.call(this, type, ...rest);
    };
  });
  if (options.touch) await page.addInitScript(() => {
    const original = window.matchMedia.bind(window);
    window.matchMedia = query => {
      const result = original(query);
      return query === '(pointer: coarse)' ? new Proxy(result, { get: (target, key) => key === 'matches' ? true : (typeof target[key] === 'function' ? target[key].bind(target) : target[key]) }) : result;
    };
  });
  if (options.hotel) await page.addInitScript(value => localStorage.setItem('taste-hotel', JSON.stringify(value)), options.hotel);
  page.on('request', request => { if (request.url().includes('vendor/leaflet/leaflet.js')) log.leaflet++; });
  if (options.data) for (const [name, rows] of Object.entries(options.data))
    await page.route('**/data/' + name + '.json', route => route.fulfill({ json: rows }));
  if (options.leafletFails) await page.route('**/vendor/leaflet/leaflet.js', route => route.abort());
  await page.route('https://**/*', async route => {
    const url = route.request().url();
    if (url.includes('tile.openstreetmap.org')) {
      log.tiles++;
      return options.tilesFail ? route.abort() : route.fulfill({ contentType: 'image/png', body: PNG });
    }
    if (url.includes('leaflet-maplibre-gl')) return route.fulfill({ contentType: 'text/javascript', body: BRIDGE });
    if (url.includes('maplibre-gl.css')) return route.fulfill({ contentType: 'text/css', body: '' });
    if (url.includes('maplibre-gl.js')) {
      log.vectorScripts++;
      if (options.holdVector) await options.holdVector;
      return options.vectorFails ? route.abort() : route.fulfill({ contentType: 'text/javascript', body: 'window.maplibregl={};' });
    }
    if (url.includes('tiles.openfreemap.org/styles')) {
      log.styles++;
      return options.vectorFails ? route.abort() : route.fulfill({ json: STYLE });
    }
    return route.abort();
  });
  return log;
}

async function ready(page) {
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#load-error')).toBeHidden();
}
async function openWhere(page, id, hash = '#dish/') {
  await page.goto('/pilot/' + hash + id);
  await ready(page);
  await expect(page.locator('#detail')).toHaveJSProperty('open', true);
  await page.locator('#dish-tab-places').click();
  await expect(page.locator('#dish-panel-places')).toBeVisible();
}
// Discover's layout switch (behind the dialog) is also named "List view".
const mapButton = page => page.locator('#detail').getByRole('button', { name: 'Map view' });
const listButton = page => page.locator('#detail').getByRole('button', { name: 'List view' });
const pins = page => page.locator('.dish-map-canvas .guide-marker');
const camera = page => page.evaluate(() => dishMapActive.camera());
async function showMap(page) {
  await mapButton(page).click();
  await expect(page.locator('.dish-map-view')).toBeVisible();
}
const hit = async control => expect.poll(() => control.evaluate(node => {
  const box = node.getBoundingClientRect();
  return node.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
})).toBe(true);

test('the list stays the default and nothing map-related loads until Map is chosen', async ({ page }) => {
  const log = await prepare(page);
  await openWhere(page, 'pho-bo');
  await expect(listButton(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(mapButton(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.dish-map-view')).toBeHidden();
  await expect(page.locator('#where-to-try')).toBeVisible();
  expect(await page.locator('.leaflet-container').count()).toBe(0);
  expect(log).toMatchObject({ tiles: 0, leaflet: 0, vectorScripts: 0, styles: 0 });
  await showMap(page);
  await expect(pins(page)).toHaveCount(4);
  await expect(page.locator('#where-to-try')).toBeHidden();
  await expect(mapButton(page)).toHaveAttribute('aria-pressed', 'true');
  expect(log.leaflet).toBe(1);
  await listButton(page).click();
  await expect(page.locator('#where-to-try')).toBeVisible();
  await expect(page.locator('.dish-map-view')).toBeHidden();
  await expect.poll(() => page.locator('.leaflet-container').count()).toBe(0);
});

test('every eligible mapped branch is pinned, not just the first page; address-only places stay reachable', async ({ page }) => {
  await prepare(page);
  await openWhere(page, 'pho-bo');
  const eligible = await page.evaluate(() => dishPlaces('pho-bo').map(join => place(join.placeId)).map(row => [row.id, !!mapPosition(row)]));
  const expectedPins = eligible.filter(([, mapped]) => mapped).map(([id]) => id).sort();
  expect(eligible.length).toBe(9);
  const listed = await page.locator('#where-to-try [data-open-kind="place"]').evaluateAll(nodes => nodes.map(node => node.dataset.openId));
  expect(listed.length).toBeLessThan(eligible.length); // the list shows one page of recommendations
  await showMap(page);
  await expect(pins(page)).toHaveCount(expectedPins.length);
  const pinned = await page.locator('[data-dish-pin]').evaluateAll(nodes => nodes.map(node => node.dataset.dishPin).sort());
  expect(pinned).toEqual(expectedPins);
  expect(expectedPins.some(id => !listed.includes(id)) || listed.length < eligible.length).toBe(true);
  await expect(page.locator('.dish-map-count')).toHaveText('4 of 9 locations on the map · 5 address only');
  const rows = page.locator('.dish-map-rows [data-place]');
  await expect(rows).toHaveCount(9);
  const addressOnly = page.locator('.dish-map-rows .map-row-unpinned');
  await expect(addressOnly).toHaveCount(5);
  for (const row of await rows.all()) await expect(row.getByRole('link', { name: /^Directions to/ })).toHaveAttribute('href', /google\.com\/maps\/dir/);
});

test('zero, one and several mapped venues each have a useful state', async ({ page }) => {
  await prepare(page);
  // Zero pins: the Map option is not offered; the list keeps every place, address and Directions.
  await openWhere(page, 'lau');
  await expect(page.locator('#dish-panel-places').getByRole('button', { name: 'Map view' })).toHaveCount(0);
  await expect(page.locator('#dish-panel-places').getByRole('button', { name: 'List view' })).toHaveCount(0);
  await expect(page.locator('.dish-map-view')).toHaveCount(0);
  await expect(page.locator('#dish-panel-places .selection-note').first()).toContainText('Map pins pending');
  await expect(page.locator('#dish-place-sort')).toBeVisible();
  await expect(page.locator('#where-to-try .place-row')).toHaveCount(3);
  await expect(page.locator('#where-to-try .place-row').getByRole('link', { name: 'Directions' })).toHaveCount(3);
  await expect(page.locator('#where-to-try .place-row').getByRole('button', { name: /city map/ })).toHaveCount(0);
  expect(await page.locator('.leaflet-container').count()).toBe(0);
  await page.locator('#where-to-try .place-open').first().click();
  await expect(page.locator('#detail-kind')).toHaveText(/place/i);
  await page.goto('/pilot/#dish/dim-sum');
  await ready(page);
  await page.locator('#dish-tab-places').click();
  await showMap(page);
  // One pin: shown at once, neighbourhood zoom, summary visible without a tap.
  await expect(pins(page)).toHaveCount(1);
  await expect(page.locator('.dish-map-selected h4')).toHaveText('Golden Dragon');
  expect((await camera(page))[2]).toBe(16);
  await expect(page.locator('.dish-map-count')).toHaveText('1 of 4 locations on the map · 3 address only');
  await expect(page.locator('.dish-map-rows .map-row-unpinned')).toHaveCount(3);
});

test('pin, row and keyboard selection show a text-only summary with Details and Directions', async ({ page }) => {
  await prepare(page);
  await openWhere(page, 'pho-bo');
  await showMap(page);
  await expect(pins(page)).toHaveCount(4);
  const first = page.locator('[data-dish-pin]').first();
  const id = await first.getAttribute('data-dish-pin');
  await expect(first).toHaveAttribute('role', 'button');
  await expect(first).toHaveAttribute('aria-label', /^View .+, pin \d$/);
  await first.click();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  const summary = page.locator('.dish-map-selected');
  await expect(summary.locator('h4')).not.toHaveText('');
  await expect(summary.getByRole('link', { name: /^Directions to/ })).toHaveAttribute('href', /google\.com\/maps\/dir/);
  await expect(summary.getByRole('button', { name: /^Details for/ })).toBeVisible();
  expect(await page.locator('.dish-map-selected img, .dish-map-rows img').count()).toBe(0);
  // Keyboard: marker Enter and Space, then a row button.
  const second = page.locator('[data-dish-pin]').nth(1);
  await second.focus();
  await page.keyboard.press('Enter');
  await expect(second).toHaveAttribute('aria-pressed', 'true');
  await expect(first).toHaveAttribute('aria-pressed', 'false');
  const third = page.locator('[data-dish-pin]').nth(2);
  await third.focus();
  await page.keyboard.press(' ');
  await expect(third).toHaveAttribute('aria-pressed', 'true');
  expect(await page.locator('.dish-map-selected h4').textContent()).toBe(await page.locator('.dish-map-rows .selected strong').textContent());
  const unpinned = page.locator('.dish-map-rows [data-place]').filter({ has: page.locator('.map-row-unpinned') }).first();
  await unpinned.locator('button').click();
  await expect(page.locator('.dish-map-selected')).toContainText('Pin not confirmed');
  await expect(page.locator('[data-dish-pin][aria-pressed="true"]')).toHaveCount(0);
  expect(id).toBeTruthy();
});

test('choosing a place far below the map brings its summary (and the map, when a pin is chosen) back into view', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await prepare(page);
  await openWhere(page, 'pho-bo');
  await showMap(page);
  await expect(pins(page)).toHaveCount(4);
  const inView = node => node.evaluate(el => {
    // The dish tabs are sticky over the top of the scrolling body.
    const box = el.getBoundingClientRect(), port = document.querySelector('#detail-body').getBoundingClientRect();
    const covered = document.querySelector('#detail-body .dish-tabs').getBoundingClientRect().bottom;
    return box.top >= Math.max(port.top, covered) - 1 && box.bottom <= port.bottom + 1;
  });
  const rows = page.locator('.dish-map-rows [data-place] button');
  // An address-only row has no pin: its summary must be visible.
  const last = rows.last();
  await last.scrollIntoViewIfNeeded();
  expect(await inView(page.locator('.dish-map-selected'))).toBe(false);
  await last.click();
  await expect(page.locator('.dish-map-selected')).toContainText('Pin not confirmed');
  await expect.poll(() => inView(page.locator('.dish-map-selected'))).toBe(true);
  await expect(last).toHaveAttribute('aria-pressed', 'true');
  // A pinned row far below: the map with its highlighted pin and the summary show together.
  await last.scrollIntoViewIfNeeded();
  const pinned = page.locator('.dish-map-rows [data-place]').filter({ hasNot: page.locator('.map-row-unpinned') }).last().locator('button').first();
  await pinned.click();
  await expect(page.locator('[data-dish-pin][aria-pressed="true"]')).toHaveCount(1);
  await expect.poll(() => inView(page.locator('.dish-map-selected'))).toBe(true);
  await expect.poll(() => inView(page.locator('.dish-map-canvas'))).toBe(true);
});

test('Details and Back restore the dish, Where to eat, Map mode, sort, selection, camera and focus', async ({ page }) => {
  await prepare(page);
  await openWhere(page, 'pho-bo');
  await page.locator('#dish-place-sort').selectOption('name');
  await showMap(page);
  await expect(pins(page)).toHaveCount(4);
  await page.locator('[data-dish-pin]').nth(2).click();
  const chosen = await page.locator('.dish-map-selected h4').textContent();
  await page.locator('.dish-map-canvas .leaflet-control-zoom-in').click();
  await page.waitForTimeout(500);
  const before = await camera(page);
  await page.locator('.dish-map-selected').getByRole('button', { name: /^Details for/ }).click();
  await expect(page.locator('#detail-title')).toHaveText(chosen);
  await expect(page.locator('.dish-map-view')).toHaveCount(0);
  await expect.poll(() => page.locator('.leaflet-container').count()).toBe(0);
  for (const back of ['ui', 'browser']) {
    if (back === 'ui') await page.locator('#detail-back').click(); else await page.goBack();
    await expect(page.locator('#detail-title')).toHaveText('Phở');
    await expect(page.locator('#dish-tab-places')).toHaveAttribute('aria-selected', 'true');
    await expect(mapButton(page)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#dish-place-sort')).toHaveValue('name');
    await expect(page.locator('.dish-map-selected h4')).toHaveText(chosen);
    await expect(pins(page)).toHaveCount(4);
    await expect(page.locator('[data-dish-pin][aria-pressed="true"]')).toHaveCount(1);
    await expect.poll(() => camera(page)).toEqual(before);
    await expect(page.locator('.dish-map-selected').getByRole('button', { name: /^Details for/ })).toBeFocused();
    if (back === 'ui') await page.locator('.dish-map-selected').getByRole('button', { name: /^Details for/ }).click();
  }
  // Escape closes the dialog and releases the map.
  await page.keyboard.press('Escape');
  await expect(page.locator('#detail')).toHaveJSProperty('open', false);
  await expect.poll(() => page.locator('.leaflet-container').count()).toBe(0);
});

test('sorting renumbers pins without changing the set; the List keeps its own order', async ({ page }) => {
  await prepare(page);
  await openWhere(page, 'pho-bo');
  await showMap(page);
  const byNumber = () => page.locator('.dish-map-rows [data-place] .map-row-number').evaluateAll(badges =>
    badges.map(badge => [Number(badge.textContent), badge.closest('[data-place]').dataset.place]));
  await expect(pins(page)).toHaveCount(4);
  const recommended = await byNumber();
  await page.locator('#dish-place-sort').selectOption('name');
  const alphabetical = await byNumber();
  expect(alphabetical.map(([, id]) => id).sort()).toEqual(recommended.map(([, id]) => id).sort());
  expect(alphabetical.map(([number]) => number)).toEqual([1, 2, 3, 4]);
  await expect(pins(page)).toHaveCount(4);
  const names = await page.locator('.dish-map-rows [data-place] strong').allTextContents();
  const mapped = names.slice(0, 4);
  expect(mapped).toEqual([...mapped].sort((a, b) => a.localeCompare(b, 'vi')));
  await expect(page.locator('.dish-map-count')).toHaveText('4 of 9 locations on the map · 5 address only');
});

test('co-located venues keep one coordinate and stay independently selectable', async ({ page }) => {
  const [places, joins] = [require('../../data/places.json'), require('../../data/dish-places.json')];
  const ids = joins.filter(join => join.dishId === 'mi-quang').map(join => join.placeId);
  const [a, b] = ['mi-quang-1a', 'que-xua'];
  expect(ids).toEqual(expect.arrayContaining([a, b]));
  const target = places.find(row => row.id === a).coordinates;
  // Quê Xưa is address-only in the release catalogue. Supply synthetic provenance solely for this injected test fixture.
  const edited = places.map(row => row.id === b ? { ...row, coordinates: { lat: target.lat, lng: target.lng },
    coordinateSource: { url: 'https://example.com/synthetic-shared-location', checkedAt: '2026-12-13', note: 'Synthetic browser regression fixture only' } } : row);
  await prepare(page, { data: { places: edited } });
  await openWhere(page, 'mi-quang');
  await showMap(page);
  await expect(pins(page)).toHaveCount(6);
  const boxes = await page.locator(`[data-dish-pin="${a}"], [data-dish-pin="${b}"]`).evaluateAll(nodes => nodes.map(node => { const r = node.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; }));
  expect(boxes[0]).toEqual(boxes[1]); // no invented offset
  await page.locator(`.dish-map-rows [data-place="${a}"] button`).click();
  const other = page.locator('.dish-map-selected .same-location-choices button');
  await expect(other).toHaveCount(1);
  await other.click();
  await expect(page.locator(`[data-dish-pin="${b}"]`)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator(`[data-dish-pin="${a}"]`)).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.dish-map-selected h4')).toBeFocused();
  await expect(page.locator('.dish-map-selected .same-location-choices button')).toHaveCount(1);
});

test('a saved hotel appears as an optional marker with straight-line distances and stays private', async ({ page }) => {
  const hotel = { name: 'Synthetic hotel', lat: 16.0626, lng: 108.2425 };
  const requests = [];
  page.on('request', request => requests.push(request.url()));
  await prepare(page, { hotel });
  await openWhere(page, 'pho-bo');
  await expect(page.locator('#dish-place-sort option')).toHaveText(['Recommended', 'A–Z', 'Nearest to my hotel']);
  await page.locator('#dish-place-sort').selectOption('distance');
  await showMap(page);
  await expect(page.locator('.dish-map-canvas .hotel-marker')).toHaveCount(1);
  await expect(page.locator('.dish-map-canvas .hotel-marker')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.dish-map-rows .hotel-distance').first()).toContainText('straight line');
  await page.locator('[data-dish-pin]').first().click();
  await expect(page.locator('.dish-map-selected .hotel-distance')).toContainText('from hotel · straight line');
  // The nearest mapped branch is pin 1 under the distance order.
  await expect(page.locator('.dish-map-rows [data-place]').first().locator('.map-row-number')).toHaveText('1');
  expect(page.url()).not.toContain('16.06');
  expect(JSON.stringify(await page.evaluate(() => history.state))).not.toContain('Synthetic');
  expect(requests.some(url => /Synthetic|16\.0626|108\.2425/.test(decodeURIComponent(url)))).toBe(false);
});

test('without a saved hotel the map needs no hotel marker or distances', async ({ page }) => {
  await prepare(page);
  await openWhere(page, 'pho-bo');
  await expect(page.locator('#dish-place-sort option')).toHaveText(['Recommended', 'A–Z']);
  await showMap(page);
  await expect(pins(page)).toHaveCount(4);
  await expect(page.locator('.dish-map-canvas .hotel-marker')).toHaveCount(0);
  await expect(page.locator('.dish-map-view .hotel-distance')).toHaveCount(0);
});

test('vector provider failure falls back to OpenStreetMap tiles with every pin and attribution', async ({ page }) => {
  const log = await prepare(page, { vectorFails: true });
  await openWhere(page, 'pho-bo');
  await showMap(page);
  await expect(page.locator('.dish-map-status')).toHaveText('Street map · OpenStreetMap');
  await expect(pins(page)).toHaveCount(4);
  await expect(page.locator('.dish-map-canvas .leaflet-control-attribution')).toContainText('OpenStreetMap');
  await expect(page.locator('.venue-coordinate-credit a').first()).toBeVisible();
  expect(log.tiles).toBeGreaterThan(0);
});

test('raster tile failure is reported, keeps the list usable and Retry mounts a fresh map', async ({ page }) => {
  await prepare(page, { vectorFails: true, tilesFail: true });
  await openWhere(page, 'pho-bo');
  await showMap(page);
  await expect(page.locator('.dish-map-status')).toContainText('Map tiles unavailable');
  await expect(page.getByRole('button', { name: 'Retry map' })).toBeVisible();
  await expect(page.locator('.dish-map-rows [data-place]')).toHaveCount(9);
  await page.getByRole('button', { name: 'Retry map' }).click();
  await expect(pins(page)).toHaveCount(4);
  await expect(page.locator('.leaflet-container')).toHaveCount(1);
});

test('a map library failure leaves places and directions available and recovers on Retry', async ({ page }) => {
  await prepare(page, { leafletFails: true });
  await openWhere(page, 'pho-bo');
  await showMap(page);
  await expect(page.locator('.map-unavailable')).toContainText('The map could not load');
  await expect(page.locator('.dish-map-rows [data-place]')).toHaveCount(9);
  await expect(page.getByRole('button', { name: 'Retry map' })).toBeVisible();
  await page.unroute('**/vendor/leaflet/leaflet.js');
  await page.getByRole('button', { name: 'Retry map' }).click();
  await expect(pins(page)).toHaveCount(4);
});

test('repeated open and close, tab and mode switches release every renderer', async ({ page }) => {
  await prepare(page);
  await openWhere(page, 'pho-bo');
  for (let round = 0; round < 3; round++) {
    await showMap(page);
    await expect(pins(page)).toHaveCount(4);
    await page.locator('#dish-tab-discover').click(); // hides the panel
    await expect.poll(() => page.locator('.leaflet-container').count()).toBe(0);
    await page.locator('#dish-tab-places').click();
    await expect(pins(page)).toHaveCount(4);
    await listButton(page).click();
    await expect.poll(() => page.locator('.leaflet-container').count()).toBe(0);
    await mapButton(page).click();
    await expect(pins(page)).toHaveCount(4);
    await page.locator('#close').click();
    await expect(page.locator('#detail')).toHaveJSProperty('open', false);
    await expect.poll(() => page.locator('.leaflet-container').count()).toBe(0);
    await page.locator('[data-open-kind="dish"][data-open-id="pho-bo"]').click();
    await page.locator('#dish-tab-places').click();
    // A fresh visit starts from the default List.
    await expect(listButton(page)).toHaveAttribute('aria-pressed', 'true');
  }
  const vec = await page.evaluate(() => window.__vec);
  expect(vec?.added ?? 0).toBe(vec?.removed ?? 0);
});

test('vector layers are added once per map and removed with it', async ({ page }) => {
  await prepare(page);
  await openWhere(page, 'pho-bo');
  await showMap(page);
  await expect(pins(page)).toHaveCount(4);
  await expect.poll(() => page.evaluate(() => window.__vec?.added)).toBe(1);
  await page.evaluate(() => window.__vec.layers[0].emit('load'));
  await expect(page.locator('.dish-map-status')).toHaveText('Map: OpenFreeMap');
  await expect(page.locator('.dish-map-canvas .leaflet-tile-pane img.leaflet-tile')).toHaveCount(0);
  await listButton(page).click();
  await expect.poll(() => page.evaluate(() => window.__vec.removed)).toBe(1);
  await expect(page.locator('.maplibregl-canvas')).toHaveCount(0);
});

test('a slow provider response after the dialog closed is discarded without errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  let release;
  const holdVector = new Promise(resolve => { release = resolve; });
  const log = await prepare(page, { holdVector });
  await openWhere(page, 'pho-bo');
  await showMap(page);
  await expect(pins(page)).toHaveCount(4);
  await expect.poll(() => log.vectorScripts).toBe(1);
  await page.locator('#close').click();
  await expect(page.locator('#detail')).toHaveJSProperty('open', false);
  release();
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.__vec?.added ?? 0)).toBe(0);
  expect(await page.locator('.leaflet-container').count()).toBe(0);
  expect(errors).toEqual([]);
  // The provider recovers for the next visit.
  await page.locator('[data-open-kind="dish"][data-open-id="pho-bo"]').click();
  await page.locator('#dish-tab-places').click();
  await showMap(page);
  await expect(pins(page)).toHaveCount(4);
  await expect.poll(() => page.evaluate(() => window.__vec.added)).toBe(1);
});

test('the main Map view is untouched, and only one vector renderer is active behind a dish dialog', async ({ page }) => {
  await prepare(page);
  await page.goto('/pilot/#map');
  await ready(page);
  await expect(page.locator('#street-map .guide-marker').first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__vec?.added)).toBe(1);
  await page.evaluate(() => window.__vec.layers[0].emit('load'));
  const mainBefore = await page.evaluate(() => ({ zoom: liveMap.getZoom(), centre: liveMap.getCenter(), selected: S.selected, filters: [S.mapArea, S.mapQuery, S.mapDish, S.mapKind, S.mapSort], layer: !!basemapLayer, status: document.querySelector('#basemap-status').textContent }));
  expect(mainBefore.layer).toBe(true);
  await page.goto('/pilot/#map/pin/pho-thin/dish/pho-bo');
  await ready(page);
  await expect(page.locator('#detail')).toHaveJSProperty('open', true);
  await page.locator('#dish-tab-places').click();
  await showMap(page);
  await expect(pins(page)).toHaveCount(4);
  // Raster only while the main vector map is behind the dialog.
  await expect(page.locator('.dish-map-status')).toHaveText('Street map · OpenStreetMap');
  await expect(page.locator('.dish-map-canvas .maplibregl-canvas')).toHaveCount(0);
  expect(await page.evaluate(() => window.__vec.added)).toBe(1);
  await page.locator('[data-dish-pin]').nth(1).click();
  await expect(page.locator('#street-map .guide-marker').first()).toBeAttached();
  await page.locator('#close').click();
  await expect(page.locator('#detail')).toHaveJSProperty('open', false);
  const mainAfter = await page.evaluate(() => ({ zoom: liveMap.getZoom(), centre: liveMap.getCenter(), selected: S.selected, filters: [S.mapArea, S.mapQuery, S.mapDish, S.mapKind, S.mapSort], layer: !!basemapLayer }));
  expect(mainAfter.zoom).toBe(mainBefore.zoom);
  expect(mainAfter.filters).toEqual(mainBefore.filters);
  expect(mainAfter.layer).toBe(true);
  expect(await page.evaluate(() => window.__vec.removed)).toBe(0); // the main layer was never removed
  await expect(page.locator('#street-map .leaflet-container, #street-map.leaflet-container')).toHaveCount(1);
});

test('touch screens scroll the dialog until Move map is chosen', async ({ page }) => {
  await prepare(page, { touch: true });
  await openWhere(page, 'pho-bo');
  await showMap(page);
  await expect(pins(page)).toHaveCount(4);
  const move = page.getByRole('button', { name: /^Move map/ });
  await expect(move).toBeVisible();
  const canvas = page.locator('.dish-map-canvas');
  const box = await canvas.boundingBox();
  const drag = async () => {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 70, box.y + box.height / 2 + 60, { steps: 6 });
    await page.mouse.up();
  };
  const start = await camera(page);
  await drag();
  expect(await camera(page)).toEqual(start);
  await move.click();
  await expect(page.getByRole('button', { name: /^Done moving/ })).toBeVisible();
  await drag();
  await expect.poll(async () => (await camera(page))[0] !== start[0]).toBe(true);
  await page.getByRole('button', { name: /^Done moving/ }).click();
  await expect(page.getByRole('button', { name: /^Move map/ })).toBeVisible();
  await hit(page.getByRole('button', { name: /^Move map/ }));
});

for (const width of [320, 390, 768, 1366]) {
  test(`dish map is usable without overflow at ${width}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: width < 700 ? 800 : 768 });
    await prepare(page);
    await openWhere(page, 'pho-bo');
    await showMap(page);
    await expect(pins(page)).toHaveCount(4);
    await page.locator('[data-dish-pin]').nth(0).click();
    const noOverflow = () => page.evaluate(() => {
      const body = document.querySelector('#detail-body');
      return document.documentElement.scrollWidth <= innerWidth + 1 && body.scrollWidth <= body.clientWidth + 1;
    });
    expect(await noOverflow()).toBe(true);
    for (const control of [mapButton(page), listButton(page), page.locator('#dish-place-sort'), page.locator('.dish-map-canvas .leaflet-control-zoom-in'),
      page.locator('.dish-map-canvas .leaflet-control-zoom-out'), page.locator('.dish-map-selected').getByRole('link', { name: /^Directions/ }),
      page.locator('.dish-map-selected').getByRole('button', { name: /^Details/ })]) {
      await control.scrollIntoViewIfNeeded();
      const size = await control.boundingBox();
      expect(size.width, 'target width').toBeGreaterThanOrEqual(43);
      expect(size.height, 'target height').toBeGreaterThanOrEqual(43);
    }
    // The pin and its map controls are inside the visible map; attribution is visible.
    const geometry = await page.evaluate(() => {
      const canvas = document.querySelector('.dish-map-canvas').getBoundingClientRect();
      const pin = document.querySelector('[data-dish-pin][aria-pressed="true"]').getBoundingClientRect();
      const attribution = document.querySelector('.dish-map-canvas .leaflet-control-attribution').getBoundingClientRect();
      return { inside: pin.left >= canvas.left && pin.right <= canvas.right && pin.top >= canvas.top && pin.bottom <= canvas.bottom,
        attributionInside: attribution.left >= canvas.left - 1 && attribution.right <= canvas.right + 1, width: canvas.width };
    });
    expect(geometry.inside).toBe(true);
    expect(geometry.attributionInside).toBe(true);
    await expect(page.locator('.dish-map-canvas .leaflet-control-attribution')).toBeVisible();
    // Orientation or window resize keeps the map sized to its container and the pin in view.
    await page.setViewportSize({ width: width === 1366 ? 1100 : width + 120, height: 640 });
    await expect.poll(() => page.evaluate(() => {
      const canvas = document.querySelector('.dish-map-canvas'), container = document.querySelector('.dish-map-canvas .leaflet-container, .dish-map-canvas.leaflet-container');
      return Math.abs(container.clientWidth - canvas.clientWidth) <= 1;
    })).toBe(true);
    expect(await noOverflow()).toBe(true);
    const picture = testInfo.outputPath('dish-map-' + width + '.png');
    await page.screenshot({ path: picture });
    await testInfo.attach('dish-map-' + width, { path: picture, contentType: 'image/png' });
  });
}
