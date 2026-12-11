const { test, expect } = require('@playwright/test');
const {useAcceptedFixture} = require('./accepted-fixture.cjs');
test.beforeEach(async ({page}) => useAcceptedFixture(page));
const catalogue = require('../../pilot/photos.json');
const dishes = require('../fixtures/accepted-20261210/dishes.json');
const places = require('../fixtures/accepted-20261210/places.json');

async function open(page, hash) {
  await page.goto('/pilot/' + hash);
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#load-error')).toBeHidden();
  await expect(page.locator('#detail')).toBeVisible();
}
async function checkOriginalPhoto(page, id) {
  const img = page.locator('#detail .detail-hero-media img');
  await expect(img).toBeVisible();
  await expect.poll(() => img.evaluate(node => node.complete && node.naturalWidth > 0)).toBe(true);
  const info = await img.evaluate(node => {
    const b = node.getBoundingClientRect();
    return { current: node.currentSrc, natural: node.naturalWidth / node.naturalHeight,
      ratio: b.width / b.height, fit: getComputedStyle(node).objectFit };
  });
  const asset = catalogue[id];
  const urls = [asset.src480, asset.src960, asset.url].filter(Boolean).map(src => new URL(src, page.url()).href);
  expect(urls).toContain(info.current);
  expect(Math.abs(info.natural - info.ratio)).toBeLessThan(0.03);
  expect(info.fit).toBe('contain');
}
async function checkHeroLayout(page, width) {
  const intro = await page.locator('#detail .detail-intro').boundingBox();
  const media = await page.locator('#detail .detail-hero-media').boundingBox();
  expect(intro).not.toBeNull(); expect(media).not.toBeNull();
  if (width > 760) expect(intro.x + intro.width).toBeLessThan(media.x);
  else expect(media.y + media.height).toBeLessThanOrEqual(intro.y + 1);
  expect(await page.locator('#detail-body').evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  await expect(page.locator('#detail-actions .primary')).toBeInViewport();
  await expect(page.locator('#detail-title')).toBeVisible();
  await expect(page.locator('#detail .image-credit-button')).toBeVisible();
}
for (const width of [320,390,768,1366]) {
  test('balanced hero preserves the original image and responsive composition at ' + width, async ({page}) => {
    await page.setViewportSize({width, height: width >= 768 ? 768 : 844});
    await open(page, '#discover/dish/mi-quang');
    const row = dishes.find(row => row.id === 'mi-quang');
    await expect(page.locator('#detail-title')).toHaveText(row.name);
    await expect(page.locator('#detail .detail-hero')).toContainText(row.englishName);
    await expect(page.locator('#detail .detail-hero')).toContainText(row.description);
    await expect(page.locator('#detail .detail-facts')).toContainText('Breakfast · Lunch');
    await expect(page.locator('#detail .image-credit-button')).toHaveText('AI illustration');
    await expect(page.locator('#hero-image-credit')).toBeHidden();
    await checkOriginalPhoto(page, 'mi-quang');
    await checkHeroLayout(page, width);
    await expect(page.locator('#dish-tab-discover')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#where-to-try')).toBeHidden();
    await page.locator('#detail-actions .primary').click();
    if (width === 1366) await expect(page.locator('#where-to-try .place-row').first()).toBeInViewport();
    await page.locator('#where-to-try [data-open-id="co-sau"]').click();
    const place = places.find(row => row.id === 'co-sau');
    await expect(page.locator('#detail-title')).toHaveText(place.name);
    await expect(page.locator('#detail .detail-hero')).toContainText(place.address);
    await expect(page.locator('#detail .detail-hero')).toContainText('Researched suggestion');
    await expect(page.locator('#detail .detail-hero')).toHaveClass(/detail-hero--text-only/);
    await expect(page.locator('#detail .detail-hero-media')).toHaveCount(0);
    await expect(page.locator('#detail .image-credit-button')).toHaveCount(0);
    await expect(page.locator('#detail-actions .primary')).toBeInViewport();
    expect(await page.locator('#detail-body').evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
    await page.locator('#detail-back').click();
    await expect(page.locator('#detail-title')).toHaveText(row.name);
  });
}
test('a coffee image stays uncropped, and a long place title and owner estimate stay in the hero', async ({page}) => {
  await open(page, '#discover/dish/ca-phe-muoi');
  await checkOriginalPhoto(page, 'ca-phe-muoi');
  await checkHeroLayout(page, 1366);
  await page.locator('#close').click();
  await expect(page.locator('#detail')).toBeHidden();
  await page.goto('/pilot/#places/place/nha-viet-ha-chuong');
  await expect(page.locator('#detail-title')).toHaveText('Bánh mì & Coffee NHÀ VIỆT');
  await expect(page.locator('#detail .detail-hero')).toContainText('Personal pick');
  await expect(page.locator('#detail .detail-hero .price-explanation')).toContainText('owner estimate');
  await expect(page.locator('#detail .detail-hero')).toHaveClass(/detail-hero--text-only/);
  await expect(page.locator('#detail .detail-hero-media')).toHaveCount(0);
  await expect(page.locator('#detail .image-credit-button')).toHaveCount(0);
  await expect(page.locator('#detail-actions .primary')).toBeInViewport();
});
test('a missing image does not hide the detail text or the primary action', async ({page}) => {
  await page.route('**/images/food/mi-quang-*.webp', route => route.abort());
  await open(page, '#discover/dish/mi-quang');
  await expect(page.locator('#detail .detail-hero-media .photo')).toHaveClass(/missing/);
  await expect(page.locator('#detail .detail-hero-media .image-credit')).toBeHidden();
  await expect(page.locator('#detail-title')).toHaveText('Mì Quảng');
  await expect(page.locator('#detail-actions .primary')).toBeInViewport();
});
