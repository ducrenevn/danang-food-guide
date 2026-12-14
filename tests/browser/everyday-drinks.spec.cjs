const {test, expect} = require('@playwright/test');
const dishes = require('../../data/dishes.json');
const joins = require('../../data/dish-places.json');
const guides = require('../../data/dish-guides.json');
const drinks = ['nuoc-mia', 'nuoc-ep', 'nuoc-dua', 'sinh-to', 'tra-sua', 'tra-tac', 'rau-ma', 'sua-dau-nanh', 'sua-bap', 'nuoc-sam', 'tra-da'];
async function open(page, hash) {
  await page.goto('/pilot/' + hash);
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#load-error')).toBeHidden();
}
test('everyday drinks are independent guides that need no venue association', () => {
  for (const id of drinks) {
    const dish = dishes.find(row => row.id === id);
    expect(dish, id).toBeTruthy();
    expect(dish.type).toBe('drink');
    expect(dish.drinkKind).toBe('everyday');
    expect(dish.image).toBeUndefined();
    expect(joins.filter(join => join.dishId === id), id + ' must not invent a venue link').toHaveLength(0);
    expect(guides.dishes[id].whereNote.length).toBeGreaterThan(20);
    expect(guides.dishes[id].sources.length).toBeGreaterThan(0);
  }
});
for (const width of [320, 390, 768, 1366]) {
  test('everyday drinks are discoverable, searchable and orderable at ' + width, async ({page}) => {
    await page.setViewportSize({width, height: width < 700 ? 800 : 768});
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await open(page, '#discover');
    await page.getByRole('button', {name: 'Everyday drinks', exact: true}).click();
    await expect(page.locator('#discover .card')).toHaveCount(drinks.length);
    // New drinks use the neutral text fallback rather than a fake photo.
    await expect(page.locator('#discover .photo.missing')).toHaveCount(drinks.length);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole('button', {name: 'All drinks', exact: true}).click();
    await expect(page.locator('#discover .card')).toHaveCount(dishes.filter(row => row.type === 'drink').length);
    await page.getByRole('searchbox', {name: 'Search dishes'}).fill('trà tắc');
    await expect(page.locator('#discover [data-open-id="tra-tac"]')).toBeVisible();
    await page.getByRole('searchbox', {name: 'Search dishes'}).fill('sugarcane');
    await expect(page.locator('#discover [data-open-id="nuoc-mia"]')).toBeVisible();
    await page.getByRole('searchbox', {name: 'Search dishes'}).fill('boba');
    await expect(page.locator('#discover [data-open-id="tra-sua"]')).toBeVisible();
    await page.getByRole('searchbox', {name: 'Search dishes'}).fill('sa pô chê');
    await expect(page.locator('#discover [data-open-id="sinh-to"]')).toBeVisible();
    expect(errors).toEqual([]);
  });
}
test('a drink guide explains how to order and where to look without a recommended venue', async ({page}) => {
  await open(page, '#dish/tra-sua');
  await expect(page.locator('#detail-title')).toHaveText('Trà sữa');
  await expect(page.locator('#detail .detail-hero--text-only')).toBeVisible();
  await expect(page.locator('#dish-tab-places')).toHaveText('Where to eat');
  await page.locator('#dish-tab-menu').click();
  await expect(page.locator('#dish-panel-menu .menu-option-group')).toHaveCount(3);
  await page.locator('#dish-panel-menu .menu-option-group summary').first().click();
  await expect(page.locator('#dish-panel-menu')).toContainText('Trà sữa đậm vị');
  await page.locator('#dish-tab-places').click();
  await expect(page.locator('#dish-panel-places')).toContainText('Look for it locally');
  await expect(page.locator('#dish-panel-places')).not.toContainText('Recommendations coming soon');
  await expect(page.locator('#where-to-try [data-open-kind="place"]')).toHaveCount(0);
});
test('the menu options of nước ép and nước dừa keep distinct copyable Vietnamese terms', async ({page}) => {
  await open(page, '#dish/nuoc-dua');
  await page.locator('#dish-tab-menu').click();
  for (const label of ['Dừa tươi', 'Nước dừa', 'Cơm dừa']) await expect(page.locator('#dish-panel-menu')).toContainText(label);
  await expect(page.locator('#dish-panel-menu')).toContainText('Coconut milk (nước cốt dừa) and coconut coffee are different drinks');
  await open(page, '#dish/nuoc-ep');
  await page.locator('#dish-tab-menu').click();
  await expect(page.locator('#dish-panel-menu')).toContainText('Nước ép cà rốt');
});
