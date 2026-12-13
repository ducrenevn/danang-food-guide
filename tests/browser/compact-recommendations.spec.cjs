const { test, expect } = require('@playwright/test');

// Compact recommendation rows (dish Where to eat and the Places view). The design goal is
// fewer vertical pixels per recommendation while keeping every catalogue fact, the 44px tap
// areas, and the keyboard and pointer behaviour. Thresholds below are measured with the
// current design plus a margin; the pre-change averages were 174/187/198 px (dish) and
// 213/224/229 px (Places) at 1366, 390 and 320 wide.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
const VIEWPORTS = [[1366, 768], [390, 844], [320, 640]];
const DISH_LIMIT = { 1366: 165, 390: 180, 320: 190 };
const PLACES_LIMIT = { 1366: 185, 390: 200, 320: 205 };

async function offline(page) {
  await page.route('https://**/*', route => route.request().url().includes('tile.openstreetmap.org')
    ? route.fulfill({ contentType: 'image/png', body: PNG }) : route.abort());
}
async function ready(page) {
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#load-error')).toBeHidden();
}
async function openWhereToEat(page, id = 'pho-bo') {
  await page.goto('/pilot/#dish/' + id);
  await ready(page);
  await expect(page.locator('#detail')).toHaveJSProperty('open', true);
  await page.locator('#dish-tab-places').click();
  await expect(page.locator('#dish-panel-places #where-to-try .place-row, #dish-panel-places #where-to-try .place-group').first()).toBeVisible();
}
const rect = locator => locator.boundingBox().then(b => b && { left: b.x, right: b.x + b.width, top: b.y, bottom: b.y + b.height, width: b.width, height: b.height });
const overlaps = (a, b) => a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5 && a.left < b.right - 0.5 && a.right > b.left + 0.5;
const average = values => values.reduce((sum, value) => sum + value, 0) / values.length;
// The extent of the text itself, not the element box (which keeps padding reserved for Save).
const textBox = locator => locator.evaluate(node => {
  const range = document.createRange(); range.selectNodeContents(node);
  const b = range.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom };
});

for (const [width, height] of VIEWPORTS) {
  test.describe(`compact recommendations at ${width}×${height}`, () => {
    test.use({ viewport: { width, height } });
    test.beforeEach(async ({ page }) => { await offline(page); });

    test('dish recommendations use less vertical space, measured over the first three cards', async ({ page }) => {
      await openWhereToEat(page);
      const heights = await page.locator('#where-to-try > .place-row').evaluateAll(nodes => nodes.slice(0, 3).map(node => node.getBoundingClientRect().height));
      expect(heights.length).toBe(3);
      expect(average(heights), 'average recommendation height').toBeLessThanOrEqual(DISH_LIMIT[width]);
    });

    test('Places view rows use less vertical space, measured over the first three rows', async ({ page }) => {
      await page.goto('/pilot/'); await ready(page);
      await page.locator('nav [data-view="library"]').first().click();
      await expect(page.locator('#library .place-row, #library .place-group').first()).toBeVisible();
      // Top-level Places items: single rows and groups (branch rows sit inside their group).
      const heights = await page.locator('#library .place-row, #library .place-group').evaluateAll(nodes => nodes
        .filter(node => node.classList.contains('place-group') || !node.closest('.place-group'))
        .slice(0, 3).map(node => node.getBoundingClientRect().height));
      expect(heights.length).toBeGreaterThanOrEqual(3);
      expect(average(heights), 'average Places row height').toBeLessThanOrEqual(PLACES_LIMIT[width]);
    });

    test('Save sits in the upper-right corner and clears the name and area text', async ({ page }) => {
      await openWhereToEat(page);
      const row = page.locator('#where-to-try > .place-row').first();
      const save = row.locator(':scope > .save');
      const card = await rect(row), button = await rect(save);
      expect(card && button).toBeTruthy();
      expect(card.right - button.right, 'Save is at the right edge').toBeLessThanOrEqual(4);
      expect(button.top - card.top, 'Save is at the top edge').toBeLessThanOrEqual(4);
      for (const text of [row.locator('.place-info > strong'), row.locator('.place-area')]) {
        expect(overlaps(await textBox(text), button), 'Save does not cover the text').toBe(false);
      }
    });

    test('provenance shares a line with the area, and the name follows on its own line', async ({ page }) => {
      await openWhereToEat(page);
      const row = page.locator('#where-to-try > .place-row').first();
      const badge = await rect(row.locator('.place-line .badge')), area = await rect(row.locator('.place-area')), name = await rect(row.locator('.place-info > strong'));
      // Where the width allows it the label and area share a line; at 320px the area wraps beneath the label.
      if (width >= 390) expect(Math.abs(badge.top - area.top), 'the label and the area start on one line').toBeLessThanOrEqual(4);
      expect(name.top, 'the name starts below the label and area').toBeGreaterThanOrEqual(Math.max(badge.bottom, area.bottom) - 1);
    });

    test('area and address are one text line for a branch, with the address kept', async ({ page }) => {
      await openWhereToEat(page);
      const branch = page.locator('#where-to-try .place-row', { hasText: 'Phở Bi Béo' });
      await expect(branch.locator('.place-area .branch-address')).toContainText('809 Ngô Quyền');
      await expect(branch.locator('.place-area')).toContainText('Sơn Trà');
    });

    test('the Where to try heading is announced, and visible only where the dialog header does not name the dish', async ({ page }) => {
      await openWhereToEat(page);
      const heading = page.getByRole('heading', { name: 'Where to try Phở', exact: true });
      await expect(heading).toHaveCount(1);
      const box = await rect(heading);
      if (width <= 360) {
        // The dialog header hides the dish name at this width, so the heading names it.
        await expect(heading).toBeVisible();
        expect(box.width, 'the heading is shown').toBeGreaterThan(100);
      } else {
        expect(box.width, 'the heading is visually hidden').toBeLessThanOrEqual(1.5);
      }
    });

    test('the places summary no longer repeats the label explanation', async ({ page }) => {
      await openWhereToEat(page);
      const summary = page.locator('#dish-panel-places .selection-note').first();
      await expect(summary).toContainText('9 places');
      await expect(summary).toContainText('without a map pin yet');
      await expect(summary).not.toContainText('labelled separately');
    });

    test('the dish Save is in the dialog header beside Close, and the footer has no duplicate', async ({ page }) => {
      await openWhereToEat(page);
      const save = page.locator('.detail-top .detail-save .save');
      await expect(save).toHaveAttribute('aria-label', 'Save: Phở');
      const saveBox = await rect(save), closeBox = await rect(page.locator('#close'));
      expect(saveBox.right, 'Save is immediately left of Close').toBeLessThanOrEqual(closeBox.left + 1);
      expect(Math.abs((saveBox.top + saveBox.bottom) / 2 - (closeBox.top + closeBox.bottom) / 2), 'Save and Close share a row').toBeLessThanOrEqual(4);
      await expect(page.locator('#detail-actions .save')).toHaveCount(0);
      await expect(save).toHaveAttribute('aria-pressed', 'false');
      await save.click();
      await expect(save).toHaveAttribute('aria-pressed', 'true');
      await save.click();
      await expect(save).toHaveAttribute('aria-pressed', 'false');
    });

    test('tap areas stay at least 44px: Save is 44px and the route buttons extend their hit area', async ({ page }) => {
      await openWhereToEat(page);
      const row = page.locator('#where-to-try > .place-row').first();
      const save = await rect(row.locator(':scope > .save'));
      expect(save.width).toBeGreaterThanOrEqual(44 - 0.001);
      expect(save.height).toBeGreaterThanOrEqual(44 - 0.001);
      const directions = row.getByRole('link', { name: 'Directions' });
      const box = await rect(directions);
      expect(box.height, 'the visible route button is compact').toBeLessThanOrEqual(38);
      // A press 2px above the visible edge still reaches the button (its hit area extends by 4px).
      const hit = await page.evaluate(({ x, y }) => {
        const node = document.elementFromPoint(x, y);
        return node?.closest('a.secondary, button.secondary')?.textContent?.trim() || null;
      }, { x: box.left + box.width / 2, y: box.top - 2 });
      expect(hit).toBe('Directions');
    });

    test('pressing a route button or a row still opens the expected destination', async ({ page }) => {
      await openWhereToEat(page);
      const link = page.locator('#where-to-try .place-row').first().getByRole('link', { name: 'Directions' });
      await expect(link).toHaveAttribute('href', /google\.com\/maps\/dir/);
      await page.locator('#where-to-try .place-row').first().locator('.place-open').click();
      await expect(page.locator('#detail-title')).toBeVisible();
    });
  });
}
