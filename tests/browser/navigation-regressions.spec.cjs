const { test, expect } = require('@playwright/test');
const {useAcceptedFixture} = require('./accepted-fixture.cjs');
test.beforeEach(async ({page}) => useAcceptedFixture(page));

const tile = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
async function openGuide(page, hash = '#discover') {
  await page.route('https://**/*', route => route.request().url().includes('tile.openstreetmap.org')
    ? route.fulfill({ contentType: 'image/png', body: tile }) : route.abort());
  await page.goto('/pilot/' + hash);
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#load-error')).toBeHidden();
}
async function dishToPlace(page) {
  await page.getByRole('button', { name: 'Explore Mì Quảng', exact: true }).click();
  await page.locator('#detail-actions .primary').click();
  await page.locator('#detail [data-open-kind="place"][data-open-id="co-sau"]').click();
  await expect(page).toHaveURL(/#discover\/place\/co-sau$/);
}
async function expectFocusOnPlace(page, id) {
  const focus = page.locator('[data-pin="' + id + '"]:focus, #map-rows [data-place="' + id + '"] button:focus');
  await expect(focus).toHaveCount(1);
  await expect(focus).toBeVisible();
  await expect(focus).toBeInViewport();
  expect(await page.evaluate(() => document.activeElement.tagName)).not.toBe('BODY');
}
async function expectTouchTarget(locator) {
  const bounds = await locator.boundingBox();
  expect(bounds).not.toBeNull();
  // Firefox can report a 44px CSS target as 43.999996px. Keep the 44px
  // requirement while allowing only floating-point measurement noise.
  const precision = 0.001;
  expect(bounds.width).toBeGreaterThanOrEqual(44 - precision);
  expect(bounds.height).toBeGreaterThanOrEqual(44 - precision);
}
async function afterPaint(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

test('typing continues in map search when the selected place is filtered out', async ({ page }) => {
  await openGuide(page, '#map');
  await expect(page.locator('.guide-marker')).toHaveCount(20);
  await page.locator('[data-pin="co-sau"]').press('Enter');
  await expect(page.locator('#compact')).toBeVisible();
  const search = page.getByRole('searchbox', { name: 'Search map places', exact: true });
  await search.focus();
  let typed = '';
  for (const character of 'banh mi') {
    await page.keyboard.type(character);
    typed += character;
    await afterPaint(page);
    await expect(search).toBeFocused();
    await expect(search).toHaveValue(typed);
  }
  await expect(page).toHaveURL(/#map$/);
  await expect(page.locator('#compact')).toBeHidden();
  await expect(page.locator('#map-rows .map-place-row')).toHaveCount(4);
  await expect(page.locator('#map-rows [data-place="co-sau"]')).toHaveCount(0);
  await page.keyboard.press('Backspace');
  await afterPaint(page);
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('banh m');
});

test('food and area filters retain their initiating keyboard focus when they dismiss a selected pin', async ({ page }) => {
  await openGuide(page, '#map');
  await expect(page.locator('.guide-marker')).toHaveCount(20);
  await page.locator('[data-pin="co-sau"]').press('Enter');
  await page.locator('.map-more-filters > summary').click();
  const food = page.getByRole('combobox', { name: 'Food', exact: true });
  await food.focus();
  await food.selectOption('banh-mi');
  await afterPaint(page);
  await expect(food).toBeFocused();
  await expect(food).toHaveValue('banh-mi');
  await expect(page.locator('#compact')).toBeHidden();
  await expect(page.locator('#map-rows .map-place-row')).toHaveCount(4);
  await food.selectOption('');
  await expect(page.locator('.guide-marker')).toHaveCount(20);
  await page.locator('[data-pin="co-sau"]').press('Enter');
  const area = page.locator('.map-area-chips [data-chip-value="hai-chau"]');
  await area.focus();
  await area.press('Enter');
  await afterPaint(page);
  await expect(area).toBeFocused();
  await expect(area).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/#map$/);
  await expect(page.locator('#compact')).toBeHidden();
  await expect(page.locator('#map-rows [data-place="co-sau"]')).toHaveCount(0);
});

test('browser history follows the real dish, place and map journey across Back, Forward and reload', async ({ page }) => {
  await openGuide(page);
  await dishToPlace(page);
  const beforeReload = await page.evaluate(() => history.length);
  await page.reload();
  await expect(page.locator('#detail-back')).toBeVisible();
  expect(await page.evaluate(() => history.length)).toBe(beforeReload);
  await page.locator('#detail-actions').getByRole('button', { name: 'Show on city map', exact: true }).click();
  await expect(page).toHaveURL(/#map\/pin\/co-sau$/);
  expect(await page.evaluate(() => history.length)).toBe(beforeReload + 1);
  await expect(page.locator('#compact .compact-text')).toBeFocused();
  await page.locator('#compact').getByRole('button', { name: 'Details', exact: true }).click();
  await expect(page).toHaveURL(/#map\/pin\/co-sau\/place\/co-sau$/);

  await page.goBack();
  await expect(page).toHaveURL(/#map\/pin\/co-sau$/);
  await expect(page.locator('#compact .compact-text')).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(/#discover\/place\/co-sau$/);
  await expect(page.locator('#detail-back')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#discover\/dish\/mi-quang$/);
  await expect(page.locator('#detail-title')).toHaveText('Mì Quảng');
  await page.goBack();
  await expect(page).toHaveURL(/#discover$/);
  await expect(page.locator('#detail')).toBeHidden();
  await expect(page.locator('#discover [data-open-kind="dish"][data-open-id="mi-quang"]')).toBeFocused();

  await page.goForward();
  await expect(page).toHaveURL(/#discover\/dish\/mi-quang$/);
  await page.goForward();
  await expect(page).toHaveURL(/#discover\/place\/co-sau$/);
  await expect(page.locator('#detail-back')).toBeVisible();
  const afterForward = await page.evaluate(() => history.length);
  await page.reload();
  await expect(page.locator('#detail-back')).toBeVisible();
  expect(await page.evaluate(() => history.length)).toBe(afterForward);
  await page.locator('#detail-back').click();
  await expect(page).toHaveURL(/#discover\/dish\/mi-quang$/);
  await page.goForward();
  await expect(page).toHaveURL(/#discover\/place\/co-sau$/);
  await expect(page.locator('#detail-back')).toBeVisible();
});

for (const dismissal of ['Escape', 'Close details']) {
  test(dismissal + ' closes every map overlay after Show on map and restores visible place focus', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openGuide(page);
    await dishToPlace(page);
    await page.locator('#detail-actions').getByRole('button', { name: 'Show on city map', exact: true }).click();
    await expect(page.locator('.guide-marker')).toHaveCount(20);
    await page.locator('#compact').getByRole('button', { name: 'Details', exact: true }).click();
    await page.locator('#detail .order-item').filter({ hasText: 'Mì Quảng' }).click();
    const back = page.locator('#detail-back'), collapse = page.locator('#collapse');
    await expect(back).toHaveText('Back');
    await expect(collapse).toHaveText('Map preview');
    await expectTouchTarget(back); await expectTouchTarget(collapse);
    const left = await back.boundingBox(), right = await collapse.boundingBox();
    expect(right.x - left.x - left.width).toBeGreaterThanOrEqual(8);
    if (dismissal === 'Escape') await page.keyboard.press('Escape');
    else await page.getByRole('button', { name: 'Close details', exact: true }).click();
    await expect(page).toHaveURL(/#map$/);
    await expect(page.locator('#detail')).toBeHidden();
    await expect(page.locator('#compact')).toBeHidden();
    await expectFocusOnPlace(page, 'co-sau');
  });
}

test('map-origin dish exploration can map an alternative place and collapse back to its original preview', async ({ page }) => {
  await openGuide(page, '#map');
  await expect(page.locator('.guide-marker')).toHaveCount(20);
  await page.locator('[data-pin="mi-quang-1a"]').press('Enter');
  await page.locator('#compact').getByRole('button', { name: 'Details', exact: true }).click();
  await page.locator('#detail .order-item').filter({ hasText: 'Mì Quảng' }).click();
  await page.locator('#detail-actions .primary').click();
  const alternative = page.locator('#where-to-try .place-row').filter({ has: page.locator('[data-open-id="co-sau"]') });
  await expect(alternative.getByRole('button', { name: /on the city map$/ })).toBeVisible();
  await alternative.locator('[data-open-id="co-sau"]').click();
  await expect(page.locator('#detail-actions').getByRole('button', { name: 'Show on city map', exact: true })).toBeVisible();
  await page.locator('#detail-actions').getByRole('button', { name: 'Show on city map', exact: true }).click();
  await expect(page).toHaveURL(/#map\/pin\/co-sau$/);
  await expect(page.locator('#compact')).toContainText('Mỳ Quảng Cô Sáu');
  await page.goBack();
  await expect(page).toHaveURL(/#map\/pin\/mi-quang-1a\/place\/co-sau$/);
  await page.locator('#detail-back').click();
  await expect(page).toHaveURL(/#map\/pin\/mi-quang-1a\/dish\/mi-quang$/);
  await alternative.getByRole('button', { name: /on the city map$/ }).click();
  await expect(page).toHaveURL(/#map\/pin\/co-sau$/);
  await page.goBack();
  await expect(page).toHaveURL(/#map\/pin\/mi-quang-1a\/dish\/mi-quang$/);
  await page.locator('#collapse').click();
  await expect(page).toHaveURL(/#map\/pin\/mi-quang-1a$/);
  await expect(page.locator('#detail')).toBeHidden();
  await expect(page.locator('#compact')).toContainText('Mì Quảng 1A');
  await expect(page.locator('#compact .compact-text')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#map$/);
  await expect(page.locator('#compact')).toBeHidden();
  await expectFocusOnPlace(page, 'mi-quang-1a');
});

test('map failure keeps a meaningful place focus after detail and compact dismissal', async ({ page }) => {
  await page.route('**/vendor/leaflet/**', route => route.abort());
  await openGuide(page);
  await dishToPlace(page);
  await page.locator('#detail-actions').getByRole('button', { name: 'Show on city map', exact: true }).click();
  await expect(page.locator('.map-unavailable')).toBeVisible();
  await expect(page.locator('#compact .compact-text')).toBeFocused();
  await page.locator('#compact').getByRole('button', { name: 'Details', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#map$/);
  await expect(page.locator('#compact')).toBeHidden();
  await expectFocusOnPlace(page, 'co-sau');
  await page.locator('#map-rows [data-place="co-sau"] button').first().press('Enter');
  await expect(page.locator('#compact')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#compact')).toBeHidden();
  await expectFocusOnPlace(page, 'co-sau');
});

test('dish imagery is disclosed immediately and generated controls have stable identity and usable touch targets', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openGuide(page);
  await expectTouchTarget(page.getByRole('button', { name: 'Grid view', exact: true }));
  await expectTouchTarget(page.getByRole('button', { name: 'List view', exact: true }));
  await expectTouchTarget(page.getByRole('button', { name: 'Save: Mì Quảng', exact: true }));
  await page.getByRole('button', { name: 'Explore Mì Quảng', exact: true }).click();
  await expect(page.locator('#detail-body > .detail-hero .photo + .image-credit .image-credit-button')).toHaveText('AI illustration');
  await page.locator('#close').click();
  await expect(page.getByRole('button', { name: 'Explore Mì Quảng', exact: true })).toBeFocused();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Places', exact: true }).click();
  await expect(page.getByRole('searchbox', { name: 'Search places', exact: true })).toHaveAttribute('name', 'search-places');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Map', exact: true }).click();
  const fields = await page.locator('#discover input, #library input, #library select, #map .map-search, #map .map-select-label select').evaluateAll(nodes => nodes.map(node => ({ id: node.id, name: node.name })));
  expect(fields.length).toBeGreaterThanOrEqual(8);
  expect(fields.every(field => field.id && field.name)).toBe(true);
  expect(new Set(fields.map(field => field.id)).size).toBe(fields.length);
});
