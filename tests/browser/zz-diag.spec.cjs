// TEMPORARY diagnostic (to be removed): records every camera-affecting call around the
// address-only row click so a CI failure message carries the timeline.
const { test, expect } = require('@playwright/test');
const { useAcceptedFixture } = require('./accepted-fixture.cjs');
test.beforeEach(async ({ page }) => useAcceptedFixture(page));
const TILE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
for (let n = 1; n <= 3; n++) test('diag ' + n, async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.route('https://**/*', route => route.request().url().includes('tile.openstreetmap.org') ? route.fulfill({ contentType: 'image/png', body: TILE }) : route.abort());
  await page.goto('/pilot/#map');
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('.guide-marker')).toHaveCount(20);
  await page.evaluate(() => {
    window.__t0 = performance.now(); window.__log = [];
    const snap = tag => { const c = document.getElementById('street-map'); const o = liveMap.getCenter(); window.__log.push([Math.round(performance.now() - window.__t0), tag, 'canvas ' + c.offsetWidth + 'x' + c.offsetHeight, 'fit ' + c.style.getPropertyValue('--map-fit-height'), 'ctr ' + o.lat.toFixed(5) + ',' + o.lng.toFixed(5), 'iw ' + innerWidth + ' cw ' + document.documentElement.clientWidth + ' sy ' + Math.round(scrollY)].join(' | ')); };
    window.__snap = snap;
    for (const m of ['invalidateSize', 'setView', 'fitBounds', 'panBy', '_rawPanBy', 'flyTo']) {
      const f = liveMap[m].bind(liveMap);
      liveMap[m] = (...a) => { const where = (new Error().stack.split('\n')[2] || '').trim().replace(/^.*\//, '').slice(0, 40); snap(m + ' pre ' + where); const r = f(...a); snap(m + ' post'); return r; };
    }
    snap('start');
  });
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.__snap('before'));
  const row = page.locator('#map-rows [data-place="ca-phe-muoi-hue-3"]');
  await row.getByRole('button', { name: /View Cà Phê Muối/ }).click();
  await expect(page.locator('#compact')).toContainText('Pin not confirmed');
  await page.evaluate(() => window.__snap('after-click'));
  await page.waitForTimeout(800);
  const log = await page.evaluate(() => { window.__snap('settled'); return window.__log; });
  throw new Error('DIAG ' + n + ' ' + log.join(' ## '));
});
