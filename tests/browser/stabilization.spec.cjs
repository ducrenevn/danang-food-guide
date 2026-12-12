const { test, expect } = require('@playwright/test');

// Height-aware regression checks for the final stabilization pass (Sol's review
// findings I1–I5). Short laptops and small phones are the cases that failed:
// sticky tabs, the dialog footer and the floating navigation hide content there.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
const VIEWPORTS = [[1366, 704], [1280, 720], [390, 844], [320, 640]];

// No provider traffic: tiles are a 1×1 PNG and every other external request fails,
// so the dish map settles on its OpenStreetMap raster fallback deterministically.
async function offline(page) {
  await page.route('https://**/*', route => route.request().url().includes('tile.openstreetmap.org')
    ? route.fulfill({ contentType: 'image/png', body: PNG }) : route.abort());
}
async function ready(page) {
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#load-error')).toBeHidden();
}
async function openDish(page, id, hash = '') {
  await page.goto('/pilot/#dish/' + id + hash);
  await ready(page);
  await expect(page.locator('#detail')).toHaveJSProperty('open', true);
}
// The part of the scrolling dialog body that is neither under the sticky tabs nor the footer.
const clearArea = page => page.evaluate(() => {
  const body = document.getElementById('detail-body').getBoundingClientRect();
  const tabs = document.querySelector('.dish-tabs')?.getBoundingClientRect();
  return { top: Math.max(body.top, tabs ? tabs.bottom : body.top), bottom: body.bottom };
});
const box = async locator => { const b = await locator.boundingBox(); return { top: b.y, bottom: b.y + b.height }; };
async function expectClear(page, locator, label) {
  const area = await clearArea(page), b = await box(locator);
  expect(b.top, label + ' starts below the sticky tabs').toBeGreaterThanOrEqual(area.top - 1);
  expect(b.bottom, label + ' ends above the footer').toBeLessThanOrEqual(area.bottom + 1);
}

for (const [width, height] of VIEWPORTS) {
  test.describe(`I1/I2 at ${width}×${height}`, () => {
    test.use({ viewport: { width, height } });
    test.beforeEach(async ({ page }) => { await offline(page); });

    test('I1 Where to eat opens with its heading and first recommendation clear of the footer', async ({ page }) => {
      await openDish(page, 'pho-bo');
      await page.locator('#dish-tab-places').click();
      const panel = page.locator('#dish-panel-places');
      await expectClear(page, panel.locator('h3').first(), 'panel heading');
      await expectClear(page, panel.locator('.dish-places-tools'), 'list/map and sort controls');
      await expectClear(page, panel.locator('.place-row, .place-group').first(), 'first recommendation');
      // Once the hero name has scrolled away, the compact header names the dish.
      await expect(page.locator('#detail-kind')).toHaveText('Phở');
    });

    test('I1 keyboard tab activation and the persistent action reveal the same content', async ({ page }) => {
      await openDish(page, 'pho-bo');
      await expect(page.locator('#detail-kind')).toHaveText('The dish guide');
      await page.locator('#dish-tab-discover').focus();
      await page.keyboard.press('ArrowRight');
      await expect(page.locator('#dish-tab-places')).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator('#dish-tab-places')).toBeFocused();
      await expectClear(page, page.locator('#dish-panel-places .place-row, #dish-panel-places .place-group').first(), 'first recommendation (keyboard)');
      await page.locator('#dish-tab-discover').click();
      await expect(page.locator('#dish-panel-discover')).toBeVisible();
      await page.locator('#detail-actions .primary').click();
      await expect(page.locator('#dish-tab-places')).toHaveAttribute('aria-selected', 'true');
      await expectClear(page, page.locator('#dish-panel-places .place-row, #dish-panel-places .place-group').first(), 'first recommendation (Find a place)');
    });

    test('I1 the menu guide opens at its introduction', async ({ page }) => {
      await openDish(page, 'pho-bo');
      await page.locator('#dish-tab-menu').click();
      await expectClear(page, page.locator('#dish-panel-menu .selection-note').first(), 'menu introduction');
      await expectClear(page, page.locator('#dish-panel-menu .detail-section').first(), 'first menu group');
    });

    for (const key of ['Enter', 'Space']) {
      test(`I2 ${key} on a distant row keeps focus with the selected summary`, async ({ page }) => {
        await openDish(page, 'pho-bo');
        await page.locator('#dish-tab-places').click();
        await page.getByRole('button', { name: 'Map view' }).click();
        const rows = page.locator('#detail .dish-map-row');
        const last = rows.last().locator('.map-place-open');
        await last.focus();
        await page.keyboard.press(key === 'Space' ? ' ' : 'Enter');
        const heading = page.locator('#detail .dish-map-selected h4');
        await expect(heading).toBeFocused();
        await expectClear(page, heading, 'selected summary heading');
        // Tab advances through the summary, not back down to the row's own link.
        await page.keyboard.press('Tab');
        const focused = page.locator(':focus');
        await expect(focused).toHaveText('Directions');
        expect(await focused.evaluate(node => !!node.closest('.dish-map-selected'))).toBe(true);
        await expectClear(page, focused, 'summary action');
        // The originating row stays reachable.
        await page.locator('#detail .dish-map-back').click();
        await expect(last).toBeFocused();
        await expectClear(page, last, 'originating row');
        await expect(last).toHaveAttribute('aria-pressed', 'true');
      });
    }

    test('I2 selecting by pointer does not move focus to the summary', async ({ page }) => {
      await openDish(page, 'pho-bo');
      await page.locator('#dish-tab-places').click();
      await page.getByRole('button', { name: 'Map view' }).click();
      await page.locator('#detail .dish-map-row .map-place-open').nth(1).click();
      await expect(page.locator('#detail .dish-map-row').nth(1)).toHaveClass(/selected/);
      await expect(page.locator('#detail .dish-map-selected h4')).not.toBeFocused();
    });
  });
}
