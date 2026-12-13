const {test, expect} = require('@playwright/test');
const guides = require('../../data/dish-guides.json');
async function open(page, hash) {
  await page.goto('/pilot/' + hash);
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#load-error')).toBeHidden();
}
const original = ['Chè Thái sầu riêng', 'Chè Thái không sầu riêng', 'Chè đậu xanh', 'Chè đậu đỏ', 'Chè mè đen', 'Chè thập cẩm', 'Chè ba màu'];
test('the chè menu keeps every original option and groups additions by how visitors choose', () => {
  const menu = guides.dishes.che.menu, labels = menu.options.map(o => o.label);
  for (const label of original) expect(labels, label).toContain(label);
  for (const label of ['Chè bưởi', 'Chè chuối nướng', 'Chè khúc bạch', 'Chè bắp', 'Chè xoa xoa hạt lựu']) expect(labels, label).toContain(label);
  expect(menu.options.every(o => o.group)).toBe(true);
  expect(menu.options.every(o => o.termIds.every(id => guides.terms[id]))).toBe(true);
  // Both chè Thái versions stay together and first; there is no separate chè Thái dish.
  expect(labels.slice(0, 2)).toEqual(['Chè Thái sầu riêng', 'Chè Thái không sầu riêng']);
  expect(Object.keys(require('../../data/dishes.json').reduce((a, d) => ({...a, [d.id]: 1}), {})).filter(id => id.startsWith('che'))).toEqual(['che']);
});
for (const width of [320, 390, 768, 1366]) {
  test('chè menu groups are compact, closed and keyboard operable at ' + width, async ({page}) => {
    await page.setViewportSize({width, height: width < 700 ? 800 : 768});
    await open(page, '#dish/che');
    await page.locator('#dish-tab-menu').click();
    const panel = page.locator('#dish-panel-menu'), groups = panel.locator('.menu-option-group');
    await expect(groups).toHaveCount(4);
    await expect(groups.locator('.menu-group-title')).toHaveText(['Fruit & jelly-style chè', 'Corn, pomelo & banana', 'Beans & sesame', 'Mixed desserts']);
    await expect(panel.locator('.menu-option-group .menu-term')).toHaveCount(12);
    await expect(panel.locator('.menu-option-group[open]')).toHaveCount(0);
    await groups.first().locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(groups.first().getByText('Chè Thái không sầu riêng', {exact: true})).toBeVisible();
    await expect(groups.first().getByText('Chè khúc bạch', {exact: true})).toBeVisible();
    await expect(groups.first().getByText('Chè xoa xoa hạt lựu', {exact: true})).toBeVisible();
    await groups.nth(1).locator('summary').click();
    await expect(groups.nth(1).getByText('Chè chuối nướng', {exact: true})).toBeVisible();
    await expect(groups.nth(1).getByText('Chè bắp', {exact: true})).toBeVisible();
    expect(await page.locator('#detail-body').evaluate(n => n.scrollWidth <= n.clientWidth + 1)).toBe(true);
  });
}
test('search still finds chè through its menu terms, including the new options', async ({page}) => {
  await open(page, '#discover');
  const search = page.getByRole('searchbox', {name: 'Search dishes'});
  for (const query of ['chè thái', 'che thai sau rieng', 'chè bưởi', 'chuối nướng', 'khúc bạch', 'pomelo', 'grilled banana', 'chè bắp', 'che xoa xoa hat luu']) {
    await search.fill(query);
    await expect(page.locator('#discover [data-open-id="che"]'), query).toBeVisible();
  }
});
