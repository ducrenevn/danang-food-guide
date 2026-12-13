const { test, expect } = require('@playwright/test');
const {useAcceptedFixture} = require('./accepted-fixture.cjs');
test.beforeEach(async ({page}) => useAcceptedFixture(page));

async function openGuide(page, hash = '') {
  await page.goto('/pilot/' + hash);
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#load-error')).toBeHidden();
}
async function captureReviewScreenshot(page, options) {
  try {
    return await page.screenshot(options);
  } catch (error) {
    // Hosted Chromium has intermittently rejected the first capture with this
    // protocol error. Retry only that failure once after a new paint;
    // screenshot failures and every usability assertion still fail the test.
    if (!String(error).includes('Protocol error (Page.captureScreenshot): Unable to capture screenshot')) throw error;
    console.warn('Retrying one screenshot after a Chromium capture protocol error.');
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    return page.screenshot(options);
  }
}
async function nav(page, name) { await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: new RegExp('^' + name) }).click(); }
async function openHotelManual(page, name = 'Test accommodation', coordinates = '16.065, 108.24') {
  await page.locator('#hotel-shortcut').click();
  await page.locator('#hotel-name-input').fill(name);
  await page.locator('.hotel-advanced summary').click();
  await page.locator('#hotel-location-input').fill(coordinates);
  await page.getByRole('button', { name: 'Use this location', exact: true }).click();
  await page.locator('#hotel-save').click();
}

test('dish search, filters and detail-to-place journey are usable', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await openGuide(page);
  await expect(page.locator('#discover .card')).toHaveCount(20);
  await page.getByRole('searchbox', { name: 'Search dishes', exact: true }).fill('banh mi');
  await expect(page.locator('#discover .card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Explore Bánh mì', exact: true }).click();
  await expect(page.locator('#detail')).toBeVisible();
  await expect(page.locator('#detail-title')).toHaveText('Bánh mì');
  await page.locator('#detail-actions .primary').click();
  await page.locator('#detail').getByRole('button', { name: /Explore Ba Hưng Bakery/ }).click();
  await expect(page.locator('#detail-title')).toContainText('Ba Hưng');
  await expect(page.locator('#detail-body')).toContainText('owner estimate');
  await page.locator('#detail-back').click();
  await expect(page.locator('#detail-title')).toHaveText('Bánh mì');
  await page.locator('#close').click();
  await expect(page.locator('#detail')).toBeHidden();
  await expect(page.getByRole('searchbox', { name: 'Search dishes', exact: true })).toHaveValue('banh mi');
  expect(errors).toEqual([]);
});

test('place search matches dishes, personal picks and meal corrections', async ({ page }) => {
  await openGuide(page, '#places');
  await expect(page.locator('#library .place-row')).toHaveCount(21);
  await page.getByRole('searchbox', { name: 'Search places', exact: true }).fill('banh mi');
  await expect(page.locator('#library .place-row')).toHaveCount(4);
  await page.getByRole('button', { name: 'Clear search places' }).click();
  await page.getByRole('combobox', { name: 'Recommendation', exact: true }).selectOption('personal');
  await expect(page.locator('#library .place-row')).toHaveCount(5);
  await page.getByRole('combobox', { name: 'Recommendation', exact: true }).selectOption('');
  await page.getByRole('combobox', { name: 'Good for', exact: true }).selectOption('lunch');
  await expect(page.locator('#library')).not.toContainText('Bún Bò Huế Bà Thương');
  await expect(page.locator('#library')).not.toContainText('Bánh Bèo – Bánh Đập');
  await page.getByRole('searchbox', { name: 'Search places', exact: true }).fill('zzzzzz');
  await expect(page.locator('#library')).toContainText('Nothing here just yet');
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  await expect(page.locator('#library .place-row')).toHaveCount(21);
});

test('saved dishes and places survive reload and can be removed', async ({ page }) => {
  await openGuide(page);
  await page.getByRole('button', { name: 'Save: Mì Quảng', exact: true }).click();
  await nav(page, 'Places');
  await page.getByRole('button', { name: /Save: Ba Hưng Bakery/, exact: false }).click();
  await nav(page, 'Saved');
  await expect(page.locator('#saved .card')).toHaveCount(1);
  await expect(page.locator('#saved .place-row')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('#saved .card')).toHaveCount(1);
  await page.locator('#saved').getByRole('button', { name: 'Remove from saved: Mì Quảng', exact: true }).click();
  await expect(page.locator('#saved .card')).toHaveCount(0);
  await expect(page.locator('#saved .place-row')).toHaveCount(1);
});

test('direct detail links close to the guide and browser Back collapses map overlays', async ({ page }) => {
  await openGuide(page, '#dish/banh-mi');
  await expect(page.locator('#detail-title')).toHaveText('Bánh mì');
  await page.locator('#close').click();
  await expect(page).toHaveURL(/#discover$/);
  await page.goto('/pilot/?entry=direct#map/pin/ba-duong/place/ba-duong');
  await expect(page.locator('#detail-title')).toContainText('Bà Dưỡng');
  await page.goBack();
  await expect(page.locator('#detail')).toBeHidden();
  await expect(page.locator('#compact')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#compact')).toBeHidden();
  await expect(page).toHaveURL(/#map$/);
  await page.goto('/pilot/#place/not-a-real-place');
  await expect(page.locator('#detail')).toBeHidden();
  await expect(page).toHaveURL(/#discover$/);
});

test('hotel save, reload, edit and remove remain local and update distance sorting', async ({ page }) => {
  await openGuide(page);
  await openHotelManual(page);
  await expect(page.locator('#hotel-shortcut')).toContainText('Test accommodation');
  expect(page.url()).not.toContain('16.065');
  expect(page.url()).not.toContain('Test');
  await page.reload();
  await expect(page.locator('#hotel-shortcut')).toContainText('Test accommodation');
  // The hotel editor opens Map, and reload preserves that route. The saved hotel
  // label alone does not establish catalogue/route readiness for navigation.
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#load-error')).toBeHidden();
  await expect(page).toHaveURL(/#map$/);
  await expect(page.locator('#map')).toBeVisible();
  await expect(page.locator('#hotel-controls')).toBeVisible();
  await nav(page, 'Places');
  await page.getByRole('combobox', { name: 'Sort places', exact: true }).selectOption('distance');
  await expect(page.locator('#library')).toContainText('straight-line');
  await expect(page.locator('#library .place-row').last()).toContainText('Cà Phê Muối');
  await page.locator('#hotel-shortcut').click();
  await page.locator('#hotel-name-input').fill('Edited accommodation');
  await page.locator('#hotel-save').click();
  await expect(page.locator('#hotel-shortcut')).toContainText('Edited accommodation');
  await page.locator('#hotel-shortcut').click();
  await page.getByRole('button', { name: 'Remove hotel', exact: true }).click();
  await expect(page.locator('#hotel-shortcut')).toContainText('My hotel');
  await page.reload();
  await expect(page.locator('#hotel-shortcut')).toContainText('My hotel');
});

test('a same-document map-detail link closes safely without an owned history stack', async ({ page }) => {
  await openGuide(page);
  await page.goto('/pilot/#map/pin/ba-duong/place/ba-duong');
  await expect(page.locator('#detail')).toBeVisible();
  await page.locator('#collapse').click();
  await expect(page.locator('#compact')).toBeVisible();
  await page.locator('#compact').getByRole('button', { name: 'Close place preview' }).click();
  await expect(page).toHaveURL(/#map$/);
  await expect(page.locator('#compact')).toBeHidden();
});

test('storage denial and corrupt data do not prevent browsing or saving for a session', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new DOMException('Blocked', 'SecurityError'); };
    Storage.prototype.setItem = () => { throw new DOMException('Blocked', 'SecurityError'); };
  });
  await openGuide(page);
  await page.getByRole('button', { name: 'Save: Mì Quảng', exact: true }).click();
  await expect(page.locator('#toast')).toContainText('this session');
  await openHotelManual(page);
  await expect(page.locator('#hotel-controls')).toContainText('session');
  await nav(page, 'Places');
  await expect(page.locator('#library .place-row')).toHaveCount(21);
});

test('save and copy feedback remains visible and announced inside a native detail dialog', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new DOMException('Blocked', 'SecurityError'); };
    Storage.prototype.setItem = () => { throw new DOMException('Blocked', 'SecurityError'); };
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: () => Promise.reject(new Error('Clipboard unavailable')),
    } });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await openGuide(page);
  await page.getByRole('button', { name: 'Explore Mì Quảng', exact: true }).click();
  await page.locator('#detail').getByRole('button', { name: 'Save: Mì Quảng', exact: true }).click();
  const feedback = page.locator('#detail-toast');
  await expect(feedback).toContainText('this session');
  await expect(feedback.locator('..')).toHaveAttribute('role', 'status');
  await expect(feedback.locator('..')).toHaveAttribute('aria-live', 'polite');
  await expect(feedback).toBeInViewport();
  expect(await feedback.evaluate(node => {
    const rect = node.getBoundingClientRect();
    return node.closest('dialog').matches(':modal') && node.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
  })).toBe(true);
  await expect(page.locator('#toast')).toBeHidden();

  await page.locator('#detail').getByRole('button', { name: 'Copy name', exact: true }).click();
  await expect(feedback).toContainText('Select and copy');
  await expect(page.locator('#detail .copy-fallback')).toBeVisible();
  await page.locator('#close').click();
  await expect(page.locator('#detail')).toBeHidden();
  await page.locator('#discover').getByRole('button', { name: 'Remove from saved: Mì Quảng', exact: true }).click();
  await expect(page.locator('#toast')).toBeVisible();
  await expect(page.locator('#toast')).toContainText('this session');
  await expect(feedback).toBeHidden();
});

test('map failure retains the complete place list and directions', async ({ page }) => {
  await page.route('**/vendor/leaflet/**', route => route.abort());
  await openGuide(page, '#map');
  await expect(page.locator('.map-unavailable')).toBeVisible();
  await expect(page.locator('#map-rows .map-place-row')).toHaveCount(21);
  await expect(page.locator('#map-rows a').first()).toHaveAttribute('href', /^https:\/\/www.google.com\/maps\/dir\//);
  await page.getByRole('searchbox', { name: 'Search map places' }).fill('banh mi');
  await expect(page.locator('#map-rows .map-place-row')).toHaveCount(4);
});

test('real map pins, selected-place sheet and map placement work without tile services', async ({ page }) => {
  await page.route('https://**/*', route => {
    if (route.request().url().includes('tile.openstreetmap.org')) return route.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64') });
    return route.abort();
  });
  await openGuide(page, '#map');
  await expect(page.locator('.guide-marker')).toHaveCount(20);
  const pin = page.locator('[data-pin="ba-duong"]');
  await pin.press('Enter');
  await expect(page.locator('#compact')).toContainText('Bánh Xèo Bà Dưỡng');
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/#map\/pin\/ba-duong$/);
  await pin.press('Enter');
  await expect(page.locator('#compact')).toBeVisible();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#compact').getByRole('button', { name: 'Details', exact: true }).click();
  await expect(page.locator('#detail')).toBeVisible();
  await page.locator('#collapse').click();
  await expect(page.locator('#detail')).toBeHidden();
  await expect(page.locator('#compact')).toBeVisible();
  await page.locator('#compact').getByRole('button', { name: 'Close place preview' }).click();
  await expect(page.locator('#compact')).toBeHidden();
  await expect(pin).toBeFocused();
  await expect(pin).toHaveAttribute('aria-pressed', 'false');
  await pin.press('Space');
  await expect(page.locator('#compact')).toBeVisible();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#compact').getByRole('button', { name: 'Close place preview' }).click();
  await expect(page.locator('#compact')).toBeHidden();
  await pin.press('Enter');
  await expect(page.locator('#compact')).toBeVisible();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#compact').getByRole('button', { name: 'Close place preview' }).click();
  await expect(page.locator('#compact')).toBeHidden();
  await page.locator('#hotel-shortcut').click();
  await page.locator('#hotel-name-input').fill('Map test hotel');
  await page.locator('#hotel-choose-map').click();
  await expect(page.locator('#hotel-crosshair')).toBeVisible();
  await page.locator('#hotel-placement').getByRole('button', { name: 'Use this spot', exact: true }).click();
  await page.locator('#hotel-save').click();
  await expect(page.locator('.hotel-marker')).toHaveCount(1);
  await expect(page.locator('#hotel-shortcut')).toContainText('Map test hotel');
  const hotelPin = page.locator('.hotel-marker:not(.hotel-draft-marker)');
  await hotelPin.press('Enter');
  await expect(page.locator('#hotel-name-input')).toBeVisible();
  await expect(page.locator('#hotel-name-input')).toHaveValue('Map test hotel');
  await page.getByRole('button', { name: 'Cancel hotel editing', exact: true }).click();
  await expect(page.locator('#hotel-form')).toBeHidden();
  await hotelPin.press('Space');
  await expect(page.locator('#hotel-name-input')).toHaveValue('Map test hotel');
  await page.getByRole('button', { name: 'Cancel hotel editing', exact: true }).click();
  await expect(page.locator('#hotel-form')).toBeHidden();
  await expect(page.locator('#hotel-shortcut')).toContainText('Map test hotel');
});

test('hotel name is text, geolocation is explicit and invalid input stays unsaved', async ({ page }) => {
  await page.addInitScript(() => {
    window.geoCalls = 0;
    Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition(success, failure) { window.geoCalls += 1; failure({ code: 1 }); } } });
  });
  await openGuide(page);
  expect(await page.evaluate(() => window.geoCalls)).toBe(0);
  await page.locator('#hotel-shortcut').click();
  await page.locator('#hotel-name-input').fill('<img src=x onerror=alert(1)>');
  await page.locator('.hotel-advanced summary').click();
  await page.locator('#hotel-location-input').fill('0, 0');
  await page.getByRole('button', { name: 'Use this location', exact: true }).click();
  await expect(page.locator('#hotel-save')).toBeDisabled();
  await page.locator('#hotel-use-location').click();
  expect(await page.evaluate(() => window.geoCalls)).toBe(1);
  await expect(page.locator('#hotel-editor-message')).toContainText('Could not get');
  await page.locator('#hotel-location-input').fill('https://www.google.com/maps/@16.066,108.24,17z');
  await page.getByRole('button', { name: 'Use this location', exact: true }).click();
  await page.locator('#hotel-save').click();
  await expect(page.locator('#hotel-shortcut img')).toHaveCount(0);
  await expect(page.locator('#hotel-shortcut')).toContainText('<img src=x onerror=alert(1)>');
});

for (const width of [320, 390, 768, 1366]) {
  test(`responsive ${width}: discovery, detail and map remain usable`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: width >= 768 ? 768 : 844 });
    await openGuide(page);
    await expect(page.locator('#discover .card').first().locator('img')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await captureReviewScreenshot(page, { path: testInfo.outputPath(`discover-${width}.png`), fullPage: false });
    await page.getByRole('button', { name: 'Explore Mì Quảng', exact: true }).click();
    await expect(page.locator('#detail-actions .primary')).toBeInViewport();
    expect(await page.locator('#detail').evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await captureReviewScreenshot(page, { path: testInfo.outputPath(`dish-${width}.png`), fullPage: false });
    await page.locator('#close').click();
    await nav(page, 'Places');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await captureReviewScreenshot(page, { path: testInfo.outputPath(`places-${width}.png`), fullPage: false });
    await nav(page, 'Map');
    await expect(page.locator('.guide-marker')).toHaveCount(20);
    await captureReviewScreenshot(page, { path: testInfo.outputPath(`map-${width}.png`), fullPage: false });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}
