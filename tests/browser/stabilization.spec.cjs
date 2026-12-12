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

// ── I4: the embedded Map is offered only when it can show a pin ───────────────────────────
test.describe('I4 map option, addresses and City map', () => {
  test.beforeEach(async ({ page }) => { await offline(page); });

  test('the Map option appears exactly for dishes with at least one confirmed pin', async ({ page }) => {
    await page.goto('/pilot/'); await ready(page);
    const result = await page.evaluate(() => {
      const mismatches = [], seen = { withPins: 0, noPins: 0 };
      for (const dishRow of S.dishes) {
        const joins = dishPlaces(dishRow.id);
        if (!joins.length) continue;
        openDetail('dish', dishRow.id);
        document.getElementById('dish-tab-places').click();
        const pinned = joins.some(join => mapPosition(place(join.placeId)));
        const panel = document.getElementById('dish-panel-places');
        const hasMap = !!panel.querySelector('button[aria-label="Map view"]');
        const rows = panel.querySelectorAll('#where-to-try .place-row').length;
        const directions = panel.querySelectorAll('#where-to-try a[href*="google.com/maps/dir"]').length;
        pinned ? seen.withPins++ : seen.noPins++;
        if (hasMap !== pinned || !directions || !rows) mismatches.push([dishRow.id, { pinned, hasMap, rows, directions }]);
        // Address-only recommendations always show where they are.
        panel.querySelectorAll('#where-to-try .place-row').forEach(row => {
          const unpinned = !row.querySelector('[aria-label$="on the city map"]');
          if (unpinned && !row.querySelector('.branch-address')) mismatches.push([dishRow.id, 'address missing']);
        });
        document.getElementById('detail').close(); disposeDishMap();
      }
      return { mismatches, seen };
    });
    expect(result.mismatches).toEqual([]);
    expect(result.seen.noPins).toBeGreaterThanOrEqual(11);
    expect(result.seen.withPins).toBeGreaterThan(15);
  });

  test('a dish with no pins keeps its places, addresses, Directions and a pending note', async ({ page }) => {
    await openDish(page, 'lau');
    await page.locator('#dish-tab-places').click();
    const panel = page.locator('#dish-panel-places');
    await expect(panel.getByRole('group', { name: 'Show places as' })).toHaveCount(0);
    await expect(panel.locator('.selection-note').first()).toContainText('Map pins pending');
    const rows = panel.locator('#where-to-try .place-row');
    await expect(rows).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      await expect(rows.nth(i).locator('.branch-address')).not.toHaveText('');
      await expect(rows.nth(i).getByRole('link', { name: 'Directions' })).toHaveAttribute('href', /google\.com\/maps\/dir/);
    }
    // A stale remembered Map mode cannot resurrect the option.
    await page.evaluate(() => history.replaceState({ ...history.state, dishPlaceView: 'map' }, '', location.hash));
    await page.reload(); await ready(page);
    await expect(page.locator('#detail .dish-map-view')).toHaveCount(0);
    await expect(page.locator('#dish-panel-places #where-to-try')).toBeVisible();
  });

  test('mixed coverage shows the address on address-only rows and summaries, and keeps counts and Directions', async ({ page }) => {
    await openDish(page, 'pho-bo');
    await page.locator('#dish-tab-places').click();
    await expect(page.locator('#dish-panel-places .selection-note').first()).toContainText('5 without a map pin yet');
    await page.getByRole('button', { name: 'Map view' }).click();
    await expect(page.locator('.dish-map-count')).toHaveText('4 of 9 locations on the map · 5 address only');
    const epic = page.locator('.dish-map-row[data-place="epic-vietnamese-bistro"]');
    await expect(epic).toContainText('10 An Thượng 5');
    await epic.locator('.map-place-open').click();
    const summary = page.locator('.dish-map-selected');
    await expect(summary.locator('h4')).toHaveText('Epic Vietnamese Bistro');
    await expect(summary).toContainText('10 An Thượng 5');
    await expect(summary).toContainText('Pin not confirmed');
    await expect(summary.getByRole('link', { name: /^Directions to/ })).toHaveAttribute('href', /destination=/);
  });

  test('the list action that leaves the dish is City map, distinct from the dish Map view', async ({ page }) => {
    await openDish(page, 'pho-bo');
    await page.locator('#dish-tab-places').click();
    await expect(page.locator('#dish-panel-places').getByRole('button', { name: 'Map view' })).toHaveCount(1);
    const action = page.locator('#where-to-try .place-row').first().getByRole('button', { name: /on the city map$/ });
    await expect(action).toHaveText('City map');
    await action.click();
    await expect(page.locator('#detail')).toHaveJSProperty('open', false);
    expect(new URL(page.url()).hash).toMatch(/^#map\/pin\//);
  });
});

// ── I5: sort and evidence describe what is on screen ──────────────────────────────────────
test.describe('I5 sort, prices and sources', () => {
  test.beforeEach(async ({ page }) => { await offline(page); });
  const names = page => page.locator('#detail .dish-map-row strong').allTextContents();
  const collator = new Intl.Collator('vi', { numeric: true });

  test('Map list follows the chosen sort across pinned and address-only rows; pins number from the mapped subset', async ({ page }) => {
    await openDish(page, 'pho-bo');
    await page.locator('#dish-tab-places').click();
    await page.getByRole('button', { name: 'Map view' }).click();
    await page.locator('#dish-place-sort').selectOption('name');
    await expect(page.locator('#detail .dish-map-row')).toHaveCount(9);
    const sorted = await names(page);
    expect(sorted.length).toBe(9);
    for (let i = 1; i < sorted.length; i++) expect(collator.compare(sorted[i - 1], sorted[i]), sorted[i - 1] + ' before ' + sorted[i]).toBeLessThanOrEqual(0);
    expect(sorted.indexOf('Epic Vietnamese Bistro')).toBeLessThan(sorted.indexOf('KHONG Vegan Kitchen'));
    const numbers = await page.locator('#detail .dish-map-row').evaluateAll(rows => rows.map(row => Number(row.querySelector('.map-row-number')?.textContent || 0)));
    expect(numbers.filter(Boolean)).toEqual([1, 2, 3, 4]);
    expect(numbers.some(value => value === 0)).toBe(true);
    // The map's pins carry the same numbers as the rows.
    const pinNumbers = await page.locator('#detail [data-dish-pin] .marker-head').allTextContents();
    expect(pinNumbers.map(Number).sort()).toEqual([1, 2, 3, 4]);
    // Recommended order is the shared catalogue ordering, the same one the List shows.
    await page.locator('#dish-place-sort').selectOption('recommended');
    const recommended = await names(page);
    await page.locator('#dish-panel-places').getByRole('button', { name: 'List view' }).click();
    const listNames = await page.locator('#where-to-try .place-row strong, #where-to-try .place-group-copy > strong').allTextContents();
    expect(listNames.slice(0, 6).every(name => recommended.includes(name) || /Phở Thìn/.test(name))).toBe(true);
  });

  test('distance order leaves places without a pin last', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('taste-hotel', JSON.stringify({ name: 'Synthetic hotel', lat: 16.0626, lng: 108.2425 })));
    await openDish(page, 'pho-bo');
    await page.locator('#dish-tab-places').click();
    await page.getByRole('button', { name: 'Map view' }).click();
    await page.locator('#dish-place-sort').selectOption('distance');
    const flags = await page.locator('#detail .dish-map-row').evaluateAll(rows => rows.map(row => !!row.querySelector('.map-row-unpinned')));
    expect(flags).toEqual([false, false, false, false, true, true, true, true, true]);
  });

  test('a branch price shows its unit once on the recommendation, with the date only when the note omits it', async ({ page }) => {
    await openDish(page, 'pho-bo');
    await page.locator('#dish-tab-places').click();
    const epic = page.locator('#where-to-try .place-row', { hasText: 'Epic Vietnamese Bistro' });
    await expect(epic.locator('.price-estimate')).toHaveText('₫85k–95k · per bowl');
    await expect(epic.locator('.description')).toContainText('Checked 11 Dec 2026');
    // A note without its own date gets the structured check date.
    await page.goto('/pilot/#dish/ca-phe-den'); await ready(page);
    await page.locator('#dish-tab-places').click();
    const long = page.locator('#where-to-try .place-row, #where-to-try .place-group').filter({ hasText: 'Long' }).first();
    await long.evaluate(node => node.open = true).catch(() => {});
    await expect(page.locator('#where-to-try .price-estimate', { hasText: '₫17k–18k' }).first()).toContainText('per drink · checked 11 Dec 2026');
  });

  test('the place view carries each dish price and the branch menu and pin references', async ({ page }) => {
    await page.goto('/pilot/#place/epic-vietnamese-bistro'); await ready(page);
    const dishes = page.locator('#detail .order-item');
    await expect(dishes.filter({ hasText: 'Phở' }).first().locator('.order-price')).toContainText('₫85k–95k · per bowl');
    await page.locator('#detail .sources-notes > summary').click();
    const refs = page.locator('#detail .sources-notes .source-links a');
    await expect(refs.filter({ hasText: /epicvietnamesebistro\.vn/ }).first()).toHaveAttribute('href', /epicvietnamesebistro\.vn/);
    await expect(page.locator('#detail .sources-notes .source-links a', { hasText: 'Map position' })).toHaveCount(0); // address-only branch has no pin evidence
    await page.goto('/pilot/#place/pho-bun-cha-ha-noi-xua'); await ready(page);
    await page.locator('#detail .sources-notes > summary').click();
    await expect(page.locator('#detail .sources-notes .source-links a', { hasText: 'Map position' })).toHaveCount(1);
  });
});
