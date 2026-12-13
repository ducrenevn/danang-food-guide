const { test, expect } = require('@playwright/test');
const {useAcceptedFixture} = require('./accepted-fixture.cjs');
test.beforeEach(async ({page}) => useAcceptedFixture(page));
async function open(page, id) {
  await page.goto('/pilot/#dish/' + id);
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#detail')).toBeVisible();
}
test('discover starts with food information, not restaurant rows; adaptive tabs', async ({page}) => {
  await open(page, 'banh-mi');
  await expect(page.locator('#dish-tab-discover')).toHaveAttribute('aria-selected','true');
  await expect(page.locator('#dish-panel-discover')).toContainText('What to expect');
  await expect(page.locator('#dish-tab-menu')).toBeVisible();
  await expect(page.locator('#dish-tab-eat')).toHaveCount(0);
  await expect(page.locator('#where-to-try')).toBeHidden();
  await page.locator('#detail-actions .primary').click();
  await expect(page.locator('#dish-tab-places')).toBeFocused();
  await expect(page.locator('#where-to-try .place-row')).toHaveCount(4);
  await expect(page.locator('#where-to-try .place-thumb')).toHaveCount(0);
  await expect(page.locator('#where-to-try')).toContainText('owner estimate');
  await page.locator('#where-to-try [data-open-id="ba-hung-nguyen-van-thoai"]').click();
  await page.locator('#detail-back').click();
  await expect(page.locator('#dish-tab-places')).toHaveAttribute('aria-selected','true');
  await expect(page.locator('#where-to-try')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#detail')).toBeHidden();
  await page.goForward();
  await expect(page.locator('#dish-tab-places')).toHaveAttribute('aria-selected','true');
  await page.reload();
  await expect(page.locator('#dish-tab-places')).toHaveAttribute('aria-selected','true');
});
test('Pho has useful translations, expandable cuts and copy fallback; no needless how-to', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('Blocked')) } }));
  await open(page, 'pho-bo');
  await page.locator('#dish-tab-menu').click();
  const panel = page.locator('#dish-panel-menu');
  await expect(panel).toContainText('Phở tái');
  await expect(panel).toContainText('rare beef');
  await expect(panel).toContainText('beef flank / brisket');
  await expect(panel.getByText('Phở sách',{exact:true})).toBeHidden();
  await panel.locator('.menu-more summary').click();
  await expect(panel.getByText('Phở sách',{exact:true})).toBeVisible();
  await panel.getByRole('button',{name:'Copy Phở tái',exact:true}).click();
  await expect(panel.locator('.copy-fallback')).toHaveValue('Phở tái');
  await expect(page.locator('#dish-tab-eat')).toHaveCount(0);
});
for (const width of [320,390,768,1366]) {
  test('how-to tabs remain usable and sticky at ' + width, async ({page}) => {
    await page.setViewportSize({width,height:width >= 768 ? 768 : 844});
    await open(page,'banh-xeo');
    const tab = page.locator('#dish-tab-eat');
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected','true');
    await expect(page.locator('#dish-panel-eat .how-to-steps li')).toHaveCount(4);
    await expect(page.locator('#dish-panel-menu')).toBeHidden();
    await tab.press('Home');
    await expect(page.locator('#dish-tab-discover')).toBeFocused();
    await tab.press('End');
    await expect(tab).toBeFocused();
    await page.locator('#detail-body').evaluate(el => el.scrollTop = el.scrollHeight);
    await expect(tab).toBeInViewport();
    const bounds = await tab.boundingBox(); expect(bounds.height).toBeGreaterThanOrEqual(43.999);
    expect(await page.locator('#detail-body').evaluate(el => el.scrollWidth <= el.clientWidth+1)).toBe(true);
    await expect(page.locator('#detail-actions .primary')).toBeInViewport();
  });
}
test('every dish has the two standard tabs; optional tabs require guidance', async ({page}) => {
  await open(page,'kem-bo');
  await expect(page.locator('#detail [role=tab]')).toHaveCount(2);
  await expect(page.locator('#dish-tab-places')).toHaveText('Where to eat (1)');
  await page.goto('/pilot/#dish/cao-lau');
  await expect(page.locator('#detail-title')).toHaveText('Cao lầu');
  await expect(page.locator('#detail [role=tab]')).toHaveCount(2);
  await expect(page.locator('#dish-tab-places')).toHaveText('Where to eat');
  await expect(page.locator('#dish-panel-discover')).not.toContainText('still choosing a place');
  await page.locator('#detail-actions .primary').click();
  await expect(page.locator('#dish-tab-places')).toBeFocused();
  await expect(page.locator('#dish-panel-places')).toContainText('Recommendations coming soon');
  await expect(page.locator('#dish-panel-places .place-row')).toHaveCount(0);
  // The footer gives its room to the places; the Discover tab is the way back to the guide.
  await expect(page.locator('#detail-actions .primary')).toBeHidden();
  await page.locator('#dish-tab-discover').click();
  await expect(page.locator('#dish-tab-discover')).toHaveAttribute('aria-selected','true');
  await expect(page.locator('#detail-actions .primary')).toHaveText('Where to eat');
});
test('unlisted dish keeps the standard pair without optional guidance', async ({page}) => {
  await page.route('**/data/dish-guides.json', route => route.abort());
  await open(page,'cao-lau');
  await expect(page.locator('#detail [role=tab]')).toHaveCount(2);
  await page.locator('#dish-tab-places').click();
  await expect(page.locator('#dish-panel-places .dish-places-pending')).toBeVisible();
});
test('unavailable optional guidance leaves the original guide usable', async ({page}) => {
  await page.route('**/data/dish-guides.json', route => route.abort());
  await open(page,'banh-mi');
  await expect(page.locator('#dish-tab-menu')).toHaveCount(0);
  await expect(page.locator('#dish-tab-discover')).toBeVisible();
  await page.locator('#detail-actions .primary').click();
  await expect(page.locator('#where-to-try .place-row')).toHaveCount(4);
});
