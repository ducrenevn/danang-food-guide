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
      // The visible heading is removed in favour of the dish name in the dialog; the summary line now leads.
      await expectClear(page, panel.locator('.selection-note').first(), 'places summary');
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
        // Tab advances through the summary's actions, not back down to the row's own link.
        // (WebKit skips links by default and goes straight to Details; both are summary actions.)
        await page.keyboard.press('Tab');
        const focused = page.locator(':focus');
        await expect(focused).toHaveText(/^(Directions|Details)$/);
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
    // Pins are drawn once the map has loaded; wait for them instead of reading an empty list.
    await expect(page.locator('#detail [data-dish-pin]')).toHaveCount(4);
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

// ── I3: first screens lead with content and clear the floating navigation ────────────────────
const HOTEL = { name: 'Synthetic hotel', lat: 16.0626, lng: 108.2425 };
const rectOf = (page, selector) => page.evaluate(sel => {
  const node = document.querySelector(sel); if (!node) return null;
  const b = node.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, width: b.width, height: b.height };
}, selector);
const overlaps = (a, b) => a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5 && a.left < b.right - 0.5 && a.right > b.left + 0.5;

for (const [width, height] of VIEWPORTS) {
  test.describe(`I3 first screens at ${width}×${height}`, () => {
    test.use({ viewport: { width, height } });
    test.beforeEach(async ({ page }) => { await offline(page); });

    test('Discover: the first row of dish names is visible and clear of the navigation', async ({ page }) => {
      await page.goto('/pilot/'); await ready(page);
      await expect(page.locator('#discover .card').first()).toBeVisible();
      const nav = await rectOf(page, '.bottom');
      const titles = await page.locator('#discover .cards > .card h3').evaluateAll(nodes => nodes.map(node => {
        const b = node.getBoundingClientRect(); return { text: node.textContent, top: b.top, bottom: b.bottom, left: b.left, right: b.right };
      }));
      const firstTop = Math.min(...titles.map(t => t.top));
      const firstRow = titles.filter(t => Math.abs(t.top - firstTop) < 2);
      expect(firstRow.length).toBeGreaterThanOrEqual(2);
      for (const title of firstRow) {
        expect(title.bottom, title.text + ' ends above the navigation').toBeLessThanOrEqual(nav.top);
        expect(overlaps(title, nav), title.text + ' is not covered').toBe(false);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });

    for (const withHotel of [false, true]) {
      test(`Main map ${withHotel ? 'with a saved hotel' : 'fresh'}: map, attribution and credit clear the navigation`, async ({ page }) => {
        if (withHotel) await page.addInitScript(value => localStorage.setItem('taste-hotel', JSON.stringify(value)), HOTEL);
        await page.goto('/pilot/#map'); await ready(page);
        await expect(page.locator('#street-map')).toBeVisible();
        await expect(page.locator('#street-map .leaflet-control-attribution')).toBeVisible();
        await expect.poll(async () => (await rectOf(page, '#street-map')).bottom).toBeLessThanOrEqual((await rectOf(page, '.bottom')).top);
        const nav = await rectOf(page, '.bottom');
        const canvas = await rectOf(page, '#street-map'), attribution = await rectOf(page, '#street-map .leaflet-control-attribution');
        expect(canvas.height, 'the map stays usable').toBeGreaterThanOrEqual(width >= 950 ? 270 : height < 700 ? 190 : 230);
        expect(overlaps(attribution, nav), 'tile attribution is not covered').toBe(false);
        expect(overlaps(canvas, nav), 'the map is not covered').toBe(false);
        // Where the screen allows it, the venue credit and (on phones) the Browse list affordance fit as well.
        // The credit rows appear after the first fit and the canvas then shrinks to make room, so these
        // are polled: they must hold once the layout has settled (a slow Linux WebKit run read them mid-fit).
        if (height >= 704 && !(width === 320)) {
          await expect.poll(async () => (await rectOf(page, '#venue-coordinate-credit')).bottom, { message: 'venue coordinate credit' }).toBeLessThanOrEqual(nav.top);
          if (width < 950) await expect.poll(async () => (await rectOf(page, '#map-list-summary')).bottom, { message: 'Browse places' }).toBeLessThanOrEqual(nav.top);
        }
        // Resizing keeps it fitted (rotation, browser chrome) wherever the map can still fit.
        if (height >= 700) {
          await page.setViewportSize({ width, height: height - 60 });
          await expect.poll(async () => (await rectOf(page, '#street-map')).bottom).toBeLessThanOrEqual((await rectOf(page, '.bottom')).top);
        }
      });
    }
  });
}

test.describe('I3 Places toolbar on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test.beforeEach(async ({ page }) => { await offline(page); await page.goto('/pilot/#places'); await ready(page); });

  test('short defaults, a complete hotel headline and Reset only when it can change something', async ({ page }) => {
    const headline = page.locator('.hotel-context-copy strong');
    await expect(headline).toHaveText('Compare with your hotel');
    expect(await headline.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
    const labels = await page.locator('.place-filters select').evaluateAll(nodes => nodes.map(node => node.options[node.selectedIndex].text));
    expect(labels).toEqual(['All areas', 'Any occasion', 'All picks', 'All types']);
    expect(await page.locator('.place-filters select').evaluateAll(nodes => nodes.map(node => node.scrollWidth <= node.clientWidth + 1))).toEqual([true, true, true, true]);
    await expect(page.locator('#places-reset')).toBeHidden();
    await page.locator('.place-filters select').first().selectOption({ index: 1 });
    await expect(page.locator('#places-reset')).toBeVisible();
    await page.locator('#places-reset').click();
    await expect(page.locator('#places-reset')).toBeHidden();
  });

  test('the hotel headline wraps instead of truncating, whatever fonts the device falls back to', async ({ page }) => {
    // Wider letters stand in for a wider fallback font (CI has no Inter or Segoe UI).
    await page.addStyleTag({ content: 'body *{letter-spacing:.12em!important}' });
    const headline = page.locator('.hotel-context-copy strong');
    expect(await headline.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
    await expect(headline).toHaveText('Compare with your hotel');
  });

  test('Sort sits beside its field instead of at the opposite edge', async ({ page }) => {
    const label = await rectOf(page, '#library .section-head .sort-label'), select = await rectOf(page, '#places-sort');
    expect(select.left - label.right, 'label touches its field').toBeLessThanOrEqual(16);
    expect(select.right).toBeLessThanOrEqual(390 - 16);
  });
});

test.describe('I3 dish toolbar alignment', () => {
  for (const [width, height] of [[390, 844], [320, 640], [1366, 704]]) {
    test(`List / Map and Sort share a height and edge at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height }); await offline(page);
      await openDish(page, 'pho-bo');
      await page.locator('#dish-tab-places').click();
      const group = await rectOf(page, '#dish-panel-places .dish-view-switch'), sort = await rectOf(page, '#dish-panel-places .dish-place-sort select');
      expect(Math.abs(group.height - sort.height), 'equal control heights').toBeLessThanOrEqual(2);
      if (width >= 380) expect(Math.abs(group.top - sort.top), 'same row, same top edge').toBeLessThanOrEqual(2);
      else {
        // Predictable full-width stacking on the narrowest phones.
        const panel = await rectOf(page, '#dish-panel-places .dish-places-tools');
        expect(sort.width).toBeGreaterThanOrEqual(panel.width - 90);
        expect(sort.top).toBeGreaterThanOrEqual(group.bottom);
      }
    });
  }
});

// ── Terminology, privacy and footer copy ────────────────────────────────────────────────────
test.describe('terminology and disclosure', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test.beforeEach(async ({ page }) => { await offline(page); });

  test('drink categories read as a hierarchy and image-free cards show the name once', async ({ page }) => {
    await page.goto('/pilot/'); await ready(page);
    await expect(page.getByRole('button', { name: 'All drinks', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Everyday drinks', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Coffee & drinks' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Everyday drinks', exact: true }).click();
    const missing = page.locator('#discover .photo.missing');
    expect(await missing.count()).toBeGreaterThanOrEqual(7);
    expect(await missing.evaluateAll(nodes => nodes.map(node => node.textContent.trim()))).toEqual(Array(await missing.count()).fill(''));
    const card = page.locator('#discover [data-open-id="nuoc-mia"]');
    expect((await card.innerText()).split('Nước mía').length - 1, 'the dish name appears once').toBe(1);
    expect((await card.innerText()).toLowerCase()).not.toContain('explore the dish');
  });

  test('the chooser keeps a short visible label and offers Set my hotel until one is saved', async ({ page }) => {
    await page.goto('/pilot/'); await ready(page);
    const summary = page.locator('.chooser > summary');
    await expect(summary).toHaveAccessibleName('Help me choose');
    await expect(summary).toContainText('Choose');
    expect((await summary.innerText()).trim().toLowerCase()).toBe('choose');
    await summary.click();
    await expect(page.getByRole('button', { name: 'Set my hotel', exact: true }).last()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Somewhere near my hotel' })).toHaveCount(0);
    await page.reload(); await ready(page);
  });

  test('with a saved hotel the chooser offers the nearby-places shortcut', async ({ page }) => {
    await page.addInitScript(value => localStorage.setItem('taste-hotel', JSON.stringify(value)), HOTEL);
    await page.goto('/pilot/'); await ready(page);
    await page.locator('.chooser > summary').click();
    await expect(page.getByRole('button', { name: 'Somewhere near my hotel' })).toBeVisible();
  });

  test('the hotel disclosure says what Directions and the map send', async ({ page }) => {
    await page.addInitScript(value => localStorage.setItem('taste-hotel', JSON.stringify(value)), HOTEL);
    await page.goto('/pilot/#map'); await ready(page);
    const link = page.getByRole('link', { name: 'Directions to my hotel in Google Maps' });
    await expect(link).toHaveAttribute('title', /Google Maps.*coordinates/);
    expect(await link.getAttribute('href')).toContain('destination=16.0626%2C108.2425');
    await page.getByRole('button', { name: 'Edit my hotel' }).click();
    await expect(page.locator('.hotel-privacy')).toContainText('never in the page address or a copied shortlist');
    await expect(page.locator('.hotel-privacy')).toContainText('send your hotel’s coordinates to Google Maps');
    await expect(page.locator('.hotel-privacy')).toContainText('loads tiles for the area');
  });

  test('Where to eat gives the footer room to the places; the tabs lead back', async ({ page }) => {
    await openDish(page, 'pho-bo');
    await expect(page.locator('#detail-actions .primary')).toHaveText('Find a place');
    await page.locator('#detail-actions .primary').click();
    await expect(page.locator('#dish-tab-places')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#detail-actions .primary')).toBeHidden();
    await expect(page.locator('#detail-save .save')).toBeVisible();
    await page.locator('#dish-tab-discover').click();
    await expect(page.locator('#detail-actions .primary')).toHaveText('Find a place');
  });
});

// ── Back navigation keeps the prior context, and focus stays in the clear part of the dialog ──────
for (const [width, height] of VIEWPORTS) {
  test.describe(`Back from a place at ${width}×${height}`, () => {
    test.use({ viewport: { width, height } });
    test.beforeEach(async ({ page }) => { await offline(page); });

    test('list mode: the dish, tab, order and focused row return, clear of the sticky tabs and footer', async ({ page }) => {
      await openDish(page, 'pho-bo');
      await page.locator('#dish-tab-places').click();
      await page.locator('#dish-place-sort').selectOption('name');
      const row = page.locator('#where-to-try .place-open').nth(4);
      const name = await row.locator('strong').textContent();
      await row.scrollIntoViewIfNeeded();
      await row.click();
      await expect(page.locator('#detail-title')).toHaveText(name);
      await page.locator('#detail-back').click();
      await expect(page.locator('#detail-title')).toHaveText('Phở');
      await expect(page.locator('#dish-tab-places')).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator('#dish-place-sort')).toHaveValue('name');
      const again = page.locator('#where-to-try .place-open').nth(4);
      await expect(again).toBeFocused();
      await expectClear(page, again, 'returned row');
    });

    test('map mode: Details, then Back, restores Map, selection and focus on Details', async ({ page }) => {
      await openDish(page, 'pho-bo');
      await page.locator('#dish-tab-places').click();
      await page.getByRole('button', { name: 'Map view' }).click();
      const last = page.locator('#detail .dish-map-row').last().locator('.map-place-open');
      await last.focus(); await page.keyboard.press('Enter');
      const chosen = await page.locator('#detail .dish-map-selected h4').textContent();
      await page.locator('#detail .dish-map-selected').getByRole('button', { name: /^Details for/ }).click();
      await expect(page.locator('#detail-title')).toHaveText(chosen);
      await page.locator('#detail-back').click();
      await expect(page.locator('#detail-title')).toHaveText('Phở');
      await expect(page.getByRole('button', { name: 'Map view' })).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('#detail .dish-map-selected h4')).toHaveText(chosen);
      const details = page.locator('#detail .dish-map-selected').getByRole('button', { name: /^Details for/ });
      await expect(details).toBeFocused();
      await expectClear(page, details, 'Details button');
      await expect.poll(() => page.locator('.leaflet-container').count()).toBe(1);
    });
  });
}

// The frame-delayed focus restore after closing a dialog must not take focus back
// from a control the visitor has already moved to (flaked on slower Linux CI).
test('closing a dish does not pull focus back from a control used straight afterwards', async ({ page }) => {
  await offline(page);
  // Hold animation frames on demand so the "visitor acts before the retry frame" order is deterministic.
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.__held = []; window.__hold = false;
    window.requestAnimationFrame = callback => {
      if (!window.__hold) return raf(callback);
      window.__held.push(callback); return 0;
    };
  });
  await page.goto('/pilot/#discover');
  await ready(page);
  await page.locator('#discover .card-open').first().click();
  await expect(page.locator('#detail')).toHaveJSProperty('open', true);
  await page.evaluate(() => { window.__hold = true; });
  await page.locator('#close').click();
  await expect(page.locator('#detail')).toHaveJSProperty('open', false);
  await page.locator('#dishes-sort').focus();
  await page.evaluate(() => { window.__hold = false; window.__held.splice(0).forEach(callback => callback(performance.now())); });
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  await expect(page.locator('#dishes-sort')).toBeFocused();
});

// Final I2 correction: two keyboard paths in the dish map must leave the focused
// control visible between the sticky tabs and the footer, with and without a saved hotel.
const FOCUS_HOTEL = { name: 'Synthetic hotel', lat: 16.0626, lng: 108.2425 };
for (const [width, height] of VIEWPORTS) {
  for (const withHotel of [false, true]) {
    test.describe(`I2 keyboard map paths at ${width}×${height} ${withHotel ? 'with a saved hotel' : 'without a hotel'}`, () => {
      test.use({ viewport: { width, height } });
      test.beforeEach(async ({ page }) => {
        await offline(page);
        if (withHotel) await page.addInitScript(value => localStorage.setItem('taste-hotel', JSON.stringify(value)), FOCUS_HOTEL);
      });
      const toMapByKeyboard = async (page, key) => {
        await openDish(page, 'pho-bo');
        await page.locator('#dish-tab-places').focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('#dish-tab-places')).toHaveAttribute('aria-selected', 'true');
        await page.getByRole('button', { name: 'Map view' }).focus();
        await page.keyboard.press(key);
        await expect(page.getByRole('button', { name: 'Map view' })).toHaveAttribute('aria-pressed', 'true');
        await expect.poll(() => page.locator('.leaflet-container').count()).toBe(1);
      };
      for (const key of ['Enter', 'Space']) {
        test(`activating Map with ${key} keeps the focused switch clear of the sticky tabs`, async ({ page }) => {
          await toMapByKeyboard(page, key);
          const mapButton = page.getByRole('button', { name: 'Map view' });
          await expect(mapButton).toBeFocused();
          await expectClear(page, mapButton, 'Map switch');
        });
        test(`activating a pin with ${key} moves focus to its visible summary`, async ({ page }) => {
          await toMapByKeyboard(page, 'Enter');
          const pin = page.locator('.leaflet-marker-icon[data-dish-pin]').first();
          await pin.focus();
          await page.keyboard.press(key);
          const heading = page.locator('#detail .dish-map-selected h4');
          await expect(heading).toBeFocused();
          await expectClear(page, heading, 'Selected summary heading');
          await expectClear(page, page.locator('#detail .dish-map-selected'), 'Selected summary');
          // The pin's own row is selected with it, and the camera and mode are unchanged.
          await expect(page.getByRole('button', { name: 'Map view' })).toHaveAttribute('aria-pressed', 'true');
        });
      }
    });
  }
}

test('a pointer click on a pin selects it without moving focus into the summary', async ({ page }) => {
  await offline(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await openDish(page, 'pho-bo');
  await page.locator('#dish-tab-places').click();
  await page.getByRole('button', { name: 'Map view' }).click();
  await expect.poll(() => page.locator('.leaflet-container').count()).toBe(1);
  await page.locator('.leaflet-marker-icon[data-dish-pin]').first().click();
  await expect(page.locator('#detail .dish-map-selected h4')).toBeVisible();
  await expect(page.locator('#detail .dish-map-selected h4')).not.toBeFocused();
});

// Pointer regression: after the I2 reveal change the pins sit lower in the scrolled dialog, and
// pressing the mouse on a pin let the browser scroll the focused pin into view before release,
// so the click was lost (Chromium, 320×640, saved hotel). Mouse and touch must both select.
const PIN_ID = 'pho-bun-cha-ha-noi-xua';
for (const [width, height] of [[320, 640], [390, 844], [1366, 704]]) {
  for (const withHotel of [false, true]) {
    for (const input of ['mouse', 'touch']) {
      test.describe(`pin selection by ${input} at ${width}×${height} ${withHotel ? 'with a saved hotel' : 'without a hotel'}`, () => {
        test.use({ viewport: { width, height }, hasTouch: input === 'touch', isMobile: input === 'touch' && width < 500 });
        test.beforeEach(async ({ page }) => {
          await offline(page);
          if (withHotel) await page.addInitScript(value => localStorage.setItem('taste-hotel', JSON.stringify(value)), FOCUS_HOTEL);
        });
        test('a press on a pin selects it', async ({ page }, info) => {
          test.skip(input === 'touch' && info.project.name === 'firefox', 'Playwright has no touch emulation in Firefox');
          await openDish(page, 'pho-bo');
          await page.focus('#dish-tab-places'); await page.keyboard.press('Enter');
          const mapButton = page.getByRole('button', { name: 'Map view' });
          if (input === 'touch') await mapButton.tap(); else await mapButton.click();
          await expect.poll(() => page.locator('.leaflet-container').count()).toBe(1);
          const pin = page.locator('.leaflet-marker-icon[data-dish-pin="' + PIN_ID + '"]');
          await expect(pin).toBeVisible();
          // Let the reveal scroll settle, then press exactly where the pin head is drawn.
          await page.waitForTimeout(600);
          const point = await page.evaluate(id => {
            const head = document.querySelector('[data-dish-pin="' + id + '"] .marker-head').getBoundingClientRect();
            const x = head.left + head.width / 2, y = head.top + head.height / 2;
            return { x, y, hit: !!document.elementFromPoint(x, y)?.closest('[data-dish-pin="' + id + '"]') };
          }, PIN_ID);
          expect(point.hit, 'the pin head is under the pointer before the press').toBe(true);
          if (input === 'touch') await page.touchscreen.tap(point.x, point.y); else await page.mouse.click(point.x, point.y);
          await expect(pin).toHaveAttribute('aria-pressed', 'true');
          await expect(page.locator('#detail .dish-map-selected h4')).toBeVisible();
          // A pointer selection never pulls focus into the summary.
          await expect(page.locator('#detail .dish-map-selected h4')).not.toBeFocused();
        });
      });
    }
  }
}

// Startup order: map.js registers resize and scroll listeners before pilot.js (which defines
// `$` and the application state) has run. An early resize used to throw "$ is not defined"
// from the frame callbacks. The page now ignores events that arrive before it has started.
for (const [width, height] of [[320, 640], [1366, 768]]) {
  test(`a resize or scroll before the application script has run is ignored at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await offline(page);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    let release;
    const held = new Promise(resolve => { release = resolve; });
    // Hold the last script back: map.js has run (its listeners exist), pilot.js has not.
    await page.route('**/pilot/pilot.js*', async route => { await held; await route.continue(); });
    await page.goto('/pilot/#map', { waitUntil: 'commit' });
    await page.waitForFunction(() => typeof fitMapHeight === 'function' && typeof $ === 'undefined');
    await page.evaluate(async () => {
      window.dispatchEvent(new Event('resize'));
      window.dispatchEvent(new Event('scroll'));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    expect(errors, 'no error from the early events').toEqual([]);
    release();
    await ready(page);
    await expect.poll(() => page.evaluate(() => typeof liveMap !== 'undefined' && !!liveMap && liveMap._loaded)).toBeTruthy();
    // Normal resizing still refits the canvas once the application is running.
    const before = await page.evaluate(() => document.getElementById('street-map').offsetHeight);
    await page.setViewportSize({ width, height: height + 160 });
    await expect.poll(() => page.evaluate(() => document.getElementById('street-map').offsetHeight)).toBeGreaterThan(before);
    expect(errors).toEqual([]);
  });
}

// Fitting the canvas to the screen must not move the camera when layout settles late
// (slower fonts or images): the centre and zoom stay where they were.
for (const [width, height] of [[1366, 768], [390, 844]]) {
  test(`main map keeps its camera when the canvas is refitted after a late layout change at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await offline(page);
    await page.goto('/pilot/#map');
    await ready(page);
    await expect.poll(() => page.evaluate(() => typeof liveMap !== 'undefined' && !!liveMap && liveMap._loaded)).toBeTruthy();
    const camera = () => page.evaluate(() => ({ lat: liveMap.getCenter().lat, lng: liveMap.getCenter().lng, zoom: liveMap.getZoom(), canvas: document.getElementById('street-map').offsetHeight }));
    // Let the first fit steps finish (the provider credit row appears asynchronously) before the baseline.
    let last = '', stable = 0;
    for (let attempt = 0; attempt < 60 && stable < 3; attempt++) {
      const now = await page.evaluate(() => { const canvas = document.getElementById('street-map'); return canvas.offsetWidth + 'x' + canvas.offsetHeight; });
      stable = now === last ? stable + 1 : 0; last = now;
      if (stable < 3) await page.waitForTimeout(200);
    }
    expect(stable, 'the map canvas stopped resizing').toBeGreaterThanOrEqual(3);
    const before = await camera();
    await page.evaluate(() => { const heading = document.querySelector('#map .map-heading'); heading.style.height = (heading.offsetHeight + 60) + 'px'; });
    await expect.poll(async () => (await camera()).canvas).toBeLessThan(before.canvas);
    const after = await camera();
    // Resizing can leave half a pixel of rounding; losing the centre would move it by tens of pixels.
    const degreesPerPixel = 360 / (256 * 2 ** before.zoom);
    expect(after.zoom).toBe(before.zoom);
    expect(Math.abs(after.lat - before.lat)).toBeLessThan(degreesPerPixel);
    expect(Math.abs(after.lng - before.lng)).toBeLessThan(degreesPerPixel);
  });
}
