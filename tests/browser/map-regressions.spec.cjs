const { test, expect } = require('@playwright/test');
const {useAcceptedFixture} = require('./accepted-fixture.cjs');
test.beforeEach(async ({page}) => useAcceptedFixture(page));

async function openMap(page, width = 1366, height = 768, hash = '#map') {
  await page.setViewportSize({ width, height });
  await page.route('https://**/*', route => {
    if (route.request().url().includes('tile.openstreetmap.org')) return route.fulfill({
      contentType: 'image/png',
      body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64'),
    });
    return route.abort();
  });
  await page.goto('/pilot/' + hash);
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#load-error')).toBeHidden();
  if (hash === '#map') {
    await expect(page.locator('.guide-marker')).toHaveCount(20);
    await settleMapLayout(page);
  }
}
// The canvas is fitted to the screen as the provider credit and other rows below it appear,
// which takes a few frames (longer on slow CI). Camera baselines are only meaningful once
// the canvas has stopped resizing, so wait until its size is unchanged across several samples.
async function settleMapLayout(page) {
  let last = '', stable = 0;
  for (let attempt = 0; attempt < 60 && stable < 3; attempt++) {
    const now = await page.evaluate(() => { const canvas = document.getElementById('street-map'); return canvas.offsetWidth + 'x' + canvas.offsetHeight; });
    stable = now === last ? stable + 1 : 0; last = now;
    if (stable < 3) await page.waitForTimeout(200);
  }
  expect(stable, 'the map canvas stopped resizing').toBeGreaterThanOrEqual(3);
}

async function camera(page) {
  return page.evaluate(() => ({
    zoom: liveMap.getZoom(),
    lat: liveMap.getCenter().lat,
    lng: liveMap.getCenter().lng,
  }));
}

async function expectHitTarget(control) {
  await expect(control).toBeInViewport();
  await expect.poll(() => control.evaluate(node => {
    const box = node.getBoundingClientRect();
    return node.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
  })).toBe(true);
}

async function expectClearPin(pin) {
  await expect.poll(() => pin.evaluate(node => {
    const pinBox = node.getBoundingClientRect();
    const canvas = document.querySelector('#street-map').getBoundingClientRect();
    const nav = document.querySelector('.bottom').getBoundingClientRect();
    const inside = pinBox.left >= canvas.left && pinBox.right <= canvas.right &&
      pinBox.top >= Math.max(canvas.top, 0) && pinBox.bottom <= Math.min(canvas.bottom, nav.top);
    const controls = [...document.querySelectorAll('#street-map .leaflet-control,.map-floating-tools,#compact:not([hidden])')];
    const covered = controls.some(control => {
      const box = control.getBoundingClientRect();
      return box.width && box.height && pinBox.left < box.right && pinBox.right > box.left && pinBox.top < box.bottom && pinBox.bottom > box.top;
    });
    return inside && !covered;
  })).toBe(true);
}

test('off-screen list selection reveals the entire pin clear of controls without changing zoom', async ({ page }) => {
  await openMap(page);
  await expect.poll(() => page.locator('.leaflet-control-zoom a').evaluateAll(controls => controls.length === 2 && controls.every(control => {
    const box = control.getBoundingClientRect();
    return box.width >= 44 && box.height >= 44;
  }))).toBe(true);
  await page.evaluate(() => liveMap.setView([16.055, 108.245], 16, { animate: false }));
  const pin = page.locator('[data-pin="mi-quang-1a"]');
  await page.locator('#map-rows [data-place="mi-quang-1a"] button').click();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await expectClearPin(pin);
  expect((await camera(page)).zoom).toBe(16);

  // Reopening an already-visible pin should retain both zoom and centre.
  const before = await camera(page);
  await page.getByRole('button', { name: 'Close place preview', exact: true }).click();
  await expect(page.locator('#compact')).toBeHidden();
  await pin.press('Enter');
  await expect(page.locator('#compact')).toBeVisible();
  await expectClearPin(pin);
  expect(await camera(page)).toEqual(before);
});

test('map numbering is consecutive and an address-only place has no numeric pin or camera jump', async ({ page }) => {
  await openMap(page);
  const expectMatchingNumbers = async () => {
    const { rows, pins } = await page.evaluate(() => ({
      rows: [...document.querySelectorAll('#map-rows [data-place]')].flatMap(row => {
        const badge = row.querySelector('.map-row-number');
        return badge ? [{ id: row.dataset.place, number: Number(badge.textContent) }] : [];
      }),
      pins: [...document.querySelectorAll('.guide-marker[data-pin]')].map(pin => ({
        id: pin.dataset.pin, number: Number(pin.querySelector('.marker-head').textContent),
      })).sort((a, b) => a.number - b.number),
    }));
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.map(row => row.number)).toEqual(Array.from({ length: rows.length }, (_, index) => index + 1));
    expect(pins).toEqual(rows);
    return rows.map(row => row.id);
  };
  const guideOrder = await expectMatchingNumbers();
  expect(guideOrder).toHaveLength(20);
  const row = page.locator('#map-rows [data-place="ca-phe-muoi-hue-3"]');
  await expect(row).toContainText('Address only');
  await expect(row.locator('.map-row-number')).toHaveCount(0);
  await expect(page.locator('[data-pin="ca-phe-muoi-hue-3"]')).toHaveCount(0);
  const before = await camera(page);
  await row.getByRole('button', { name: /View Cà Phê Muối/ }).click();
  await expect(page.locator('#compact')).toContainText('Pin not confirmed');
  expect(await camera(page)).toEqual(before);
  await expect(row.getByRole('link', { name: /Directions to/ })).toHaveAttribute('href', /^https:\/\/www\.google\.com\/maps\/dir\//);

  await page.getByRole('button', { name: 'Close place preview', exact: true }).click();
  await page.locator('.map-more-filters > summary').click();
  await page.getByRole('combobox', { name: 'Sort places', exact: true }).selectOption('name');
  const alphabetical = await expectMatchingNumbers();
  expect(alphabetical).not.toEqual(guideOrder);
  expect([...alphabetical].sort()).toEqual([...guideOrder].sort());
  await page.getByRole('combobox', { name: 'Food', exact: true }).selectOption('banh-mi');
  const filtered = await expectMatchingNumbers();
  expect(filtered.length).toBeLessThan(guideOrder.length);
});

test('selecting a map pin reveals its highlighted desktop row inside the list scroller', async ({ page }) => {
  await openMap(page);
  await page.evaluate(() => {
    const point = place('pho-thin').coordinates;
    liveMap.setView([point.lat, point.lng], 18, { animate: false });
    document.querySelector('.map-list').scrollTop = 0;
  });
  const scrollBefore = await page.evaluate(() => window.scrollY);
  await page.locator('[data-pin="pho-thin"]').click();
  const row = page.locator('#map-rows [data-place="pho-thin"]');
  await expect(row).toHaveClass(/selected/);
  await expect.poll(() => row.evaluate(node => {
    const list = node.closest('.map-list'), box = node.getBoundingClientRect();
    const frame = list.getBoundingClientRect(), summary = list.querySelector('summary').getBoundingClientRect();
    return list.scrollTop > 0 && box.top >= summary.bottom && box.bottom <= frame.bottom;
  })).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
});

test('the final mobile map row and its actions remain reachable above previews of different heights', async ({ page }) => {
  await openMap(page, 390, 844);
  await page.locator('[data-pin="ba-duong"]').press('Enter');
  await expect(page.locator('#compact')).toBeVisible();
  await page.locator('#map-list-summary').click();
  const last = page.locator('#map-rows [data-place="golden-dragon"]');
  const checkLastRow = async () => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(() => last.evaluate(node => node.getBoundingClientRect().bottom <= document.querySelector('#compact').getBoundingClientRect().top - 12)).toBe(true);
    await expectHitTarget(last.locator('button'));
    await expectHitTarget(last.getByRole('link', { name: 'Directions to Golden Dragon', exact: true }));
  };
  await checkLastRow();
  await page.locator('#map-rows [data-place="ca-phe-muoi-hue-3"] button').click();
  await expect(page.locator('#compact')).toContainText('Pin not confirmed');
  await checkLastRow();
});

test('explicit Show on map uses neighbourhood zoom and keeps the desktop preview above map captions', async ({ page }) => {
  await openMap(page, 1366, 768, '#place/co-sau');
  await page.getByRole('button', { name: 'Show on city map', exact: true }).click();
  await expect(page.locator('.guide-marker')).toHaveCount(20);
  await expect.poll(async () => (await camera(page)).zoom).toBeGreaterThanOrEqual(16);
  const inspectPreview = async () => {
    await expect.poll(() => page.locator('#compact').evaluate(node => {
      const sheet = node.getBoundingClientRect(), canvas = document.querySelector('#street-map').getBoundingClientRect();
      const summary = document.querySelector('.map-tools').getBoundingClientRect();
      const attribution = document.querySelector('.leaflet-control-attribution').getBoundingClientRect();
      return sheet.left >= canvas.left && sheet.right <= canvas.right && sheet.bottom <= summary.top && sheet.bottom <= attribution.top - 4;
    })).toBe(true);
  };
  await inspectPreview();
  await page.evaluate(() => window.scrollBy(0, 120));
  await inspectPreview();
});

test('Escape and Cancel exit hotel placement and restore a visible trigger without losing the draft', async ({ page }) => {
  await openMap(page, 390, 844);
  await page.locator('[data-pin="ba-duong"]').press('Enter');
  await page.locator('#hotel-shortcut').click();
  const name = page.locator('#hotel-name-input'), choose = page.locator('#hotel-choose-map');
  await expect(name).toBeFocused();
  await name.fill('Map cancellation regression');
  await choose.click();
  await expect(page.locator('#hotel-crosshair')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#hotel-crosshair')).toBeHidden();
  await expect(choose).toBeFocused();
  await expectHitTarget(choose);
  await expect(name).toHaveValue('Map cancellation regression');
  await choose.click();
  await page.locator('#hotel-placement').getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(choose).toBeFocused();
  await expectHitTarget(choose);

  await page.locator('.hotel-advanced summary').click();
  await page.locator('#hotel-location-input').fill('16.065, 108.24');
  await page.getByRole('button', { name: 'Use this location', exact: true }).click();
  await page.locator('#hotel-save').click();
  const directions = page.getByRole('link', { name: 'Directions to my hotel in Google Maps', exact: true });
  await expect(directions).toHaveText('Directions');
  await expect(directions).toHaveAttribute('href', /^https:\/\/www\.google\.com\/maps\/dir\//);
});
