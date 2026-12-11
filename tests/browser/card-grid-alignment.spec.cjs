const { test, expect } = require('@playwright/test');
const {useAcceptedFixture} = require('./accepted-fixture.cjs');
test.beforeEach(async ({page}) => useAcceptedFixture(page));

// Compare the actual layout, not the source CSS. Every image and title
// should start at the same offset, including cards with missing imagery.
async function measureGrid(page, selector, expectedCount) {
  const cards = page.locator(selector + ' .cards:not(.list) > .card');
  await expect(cards).toHaveCount(expectedCount);
  await page.locator('body').evaluate(() => document.fonts.ready);
  const rows = await cards.evaluateAll(nodes => nodes.map(card => {
    const bounds = el => {
      const r = el.getBoundingClientRect();
      return { x:r.x, y:r.y, width:r.width, height:r.height, bottom:r.bottom };
    };
    return {
      id: card.querySelector('.card-open').dataset.openId,
      card: bounds(card),
      photo: bounds(card.querySelector('.photo')),
      title: bounds(card.querySelector('h3')),
      footer: bounds(card.querySelector('.place-count')),
      border: parseFloat(getComputedStyle(card).borderTopWidth),
      fits: card.scrollWidth <= card.clientWidth + 1 &&
        card.querySelector('.card-open').scrollHeight <= card.querySelector('.card-open').clientHeight + 1
    };
  }));
  for (const r of rows) {
    expect(r.fits, r.id + ' fits without clipping').toBe(true);
    expect(Math.abs(r.photo.y - r.card.y - r.border), r.id + ' photo starts at top').toBeLessThanOrEqual(1);
    expect(Math.abs(r.photo.width / r.photo.height - 4/3), r.id + ' consistent photo frame').toBeLessThan(0.03);
    expect(r.title.y, r.id + ' title below photo').toBeGreaterThanOrEqual(r.photo.bottom);
    expect(r.footer.bottom, r.id + ' footer within card').toBeLessThanOrEqual(r.card.bottom);
    const peers = rows.filter(p => Math.abs(p.card.y - r.card.y) <= 1);
    for (const p of peers) {
      expect(Math.abs(p.card.height - r.card.height), p.id + ' / ' + r.id + ' row height').toBeLessThanOrEqual(1);
      expect(Math.abs(p.photo.y - r.photo.y), p.id + ' / ' + r.id + ' photo top').toBeLessThanOrEqual(1);
      expect(Math.abs(p.photo.bottom - r.photo.bottom), p.id + ' / ' + r.id + ' photo bottom').toBeLessThanOrEqual(1);
      expect(Math.abs(p.title.y - r.title.y), p.id + ' / ' + r.id + ' title top').toBeLessThanOrEqual(1);
      expect(Math.abs(p.footer.bottom - r.footer.bottom), p.id + ' / ' + r.id + ' footer bottom').toBeLessThanOrEqual(1);
    }
  }
}

for (const width of [320, 390, 768, 1366]) {
  test('grid aligns dish cards with unequal text lengths at ' + width, async ({page}) => {
    await page.setViewportSize({width,height:width >= 768 ? 768 : 844});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/pilot/#discover');
    await expect(page.locator('#loading')).toBeHidden();
    await expect(page.locator('#load-error')).toBeHidden();
    await measureGrid(page, '#discover', 20);
  });
}

test('saved cards, missing photo and list view remain usable', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(() => localStorage.setItem('taste-saved', JSON.stringify(['dish:banh-xeo','dish:pho-bo','dish:banh-mi','dish:bun-cha'])));
  await page.route('**/images/food/pho-bo-*.webp', route => route.abort());
  await page.goto('/pilot/#saved');
  await expect(page.locator('#saved [data-open-id="pho-bo"] .photo')).toHaveClass(/missing/);
  await measureGrid(page, '#saved', 4);
  await page.getByRole('navigation',{name:'Main navigation'}).getByRole('button',{name:'Discover',exact:true}).click();
  await page.getByRole('button',{name:'List view',exact:true}).click();
  await expect(page.locator('#discover .cards.list > .card')).toHaveCount(20);
  const horizontal = await page.locator('#discover [data-open-id="banh-xeo"]').evaluate(el => {
    const a=el.querySelector('.photo').getBoundingClientRect(),b=el.querySelector('.card-copy').getBoundingClientRect();
    return a.right <= b.left + 1;
  });
  expect(horizontal).toBe(true);
  await page.getByRole('button',{name:'Explore Bánh xèo',exact:true}).click();
  await expect(page.locator('#detail-title')).toHaveText('Bánh xèo');
  await page.locator('#close').click();
  await page.getByRole('button',{name:'Grid view',exact:true}).click();
  await measureGrid(page, '#discover', 20);
});
