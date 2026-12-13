const {test, expect} = require('@playwright/test');
const baseDishes = require('../fixtures/accepted-20261210/dishes.json');
const baseGuides = require('../fixtures/accepted-20261210/dish-guides.json');
const tile = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
const evidence = {verifiedAt: '2026-12-11', sources: [{url: 'https://example.com/synthetic', checkedAt: '2026-12-11', note: 'Synthetic regression evidence only'}]};
const coordinateSource = {url: 'https://example.com/synthetic-pin', checkedAt: '2026-12-11', note: 'Synthetic test pin'};
const hotel = {name: 'Synthetic hotel', lat: 16.06, lng: 108.24};
const brandGroup = {id: 'zeta-kitchen', name: 'Zeta Kitchen'};
const at = (lat) => ({coordinates: {lat, lng: 108.24}, coordinateSource});
const make = (id, name, area, extra = {}) => ({id, name, area, address: id + ' synthetic address', description: 'Synthetic listing',
  kind: 'food', cuisine: 'vietnamese', mealTimes: ['lunch'], status: 'verified', recommendationType: 'researched', ...evidence, ...extra});
// Synthetic places only. Two branches share a brand; one branch has no pin.
const places = [
  make('s-dong', 'Đồng Quán', 'hai-chau', {...at(16.10), recommendationType: 'personal'}),
  make('s-an-vat', 'Ăn Vặt', 'hai-chau'),
  make('s-dung', 'Dũng Quán', 'my-khe', at(16.07)),
  make('s-an-nhien', 'An Nhiên', 'son-tra', at(16.065)),
  make('s-zeta-alpha', 'Zeta Kitchen – Alpha', 'son-tra', {brandGroup, ...at(16.09)}),
  make('s-zeta-beta', 'Zeta Kitchen – Beta', 'hai-chau', {brandGroup, ...at(16.0605)}),
  make('s-zeta-gamma', 'Zeta Kitchen – Gamma', 'hai-chau', {brandGroup}),
];
const joins = places.map(p => ({dishId: 'mi-quang', placeId: p.id, orderNote: 'Note ' + p.id, ...evidence}));
async function setup(page, {withHotel = false} = {}) {
  if (withHotel) await page.addInitScript(value => localStorage.setItem('taste-hotel', JSON.stringify(value)), hotel);
  const data = {'dishes': baseDishes, 'places': places, 'dish-places': joins, 'dish-guides': baseGuides};
  for (const [file, json] of Object.entries(data)) await page.route('**/data/' + file + '.json', r => r.fulfill({json}));
  await page.route('https://**/*', r => r.request().url().includes('tile.openstreetmap.org') ? r.fulfill({contentType: 'image/png', body: tile}) : r.abort());
}
async function open(page, hash) {
  await page.goto('/pilot/' + hash);
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#load-error')).toBeHidden();
}
const topLevel = page => page.locator('#library-results .place-results').evaluate(list =>
  [...list.children].map(node => node.querySelector('.place-group-copy strong, .place-info strong').textContent));
const sortBox = page => page.getByRole('combobox', {name: 'Sort places', exact: true});
const optionLabels = locator => locator.locator('option').allTextContents();

test('without a hotel Places offers recommended and A–Z only; Vietnamese diacritics and brand names sort naturally', async ({page}) => {
  await setup(page); await open(page, '#places');
  expect(await optionLabels(sortBox(page))).toEqual(['Recommended', 'A–Z']);
  // Personal picks lead the recommended order; the rest keep catalogue order.
  expect((await topLevel(page))[0]).toBe('Đồng Quán');
  await sortBox(page).selectOption('name');
  expect(await topLevel(page)).toEqual(['An Nhiên', 'Ăn Vặt', 'Dũng Quán', 'Đồng Quán', 'Zeta Kitchen']);
  await expect(sortBox(page)).toBeFocused();
  await expect(page.locator('#library-results .result-count')).toContainText('5 recommendations · 7 locations');
});

test('nearest to my hotel sorts the closest eligible branch first, with unpinned places last', async ({page}) => {
  await setup(page, {withHotel: true}); await open(page, '#places');
  expect(await optionLabels(sortBox(page))).toEqual(['Recommended', 'A–Z', 'Nearest to my hotel']);
  await sortBox(page).selectOption('distance');
  // Zeta's nearest branch (Beta, about 55 m) outranks every single place.
  expect(await topLevel(page)).toEqual(['Zeta Kitchen', 'An Nhiên', 'Dũng Quán', 'Đồng Quán', 'Ăn Vặt']);
  await expect(page.locator('#library-results')).toContainText('Places without a map pin appear last');
  await expect(page.locator('#library-results .place-group-summary')).toContainText('Closest mapped branch: Zeta Kitchen – Beta');
  // Filtering happens before grouping: in Sơn Trà only the Alpha branch is eligible, so Zeta moves down.
  await page.getByLabel('Neighbourhood').selectOption('son-tra');
  expect(await topLevel(page)).toEqual(['An Nhiên', 'Zeta Kitchen – Alpha']);
  await page.getByLabel('Neighbourhood').selectOption('hai-chau');
  expect(await topLevel(page)).toEqual(['Zeta Kitchen', 'Đồng Quán', 'Ăn Vặt']);
  const unknown = page.locator('#library-results [data-open-id="s-an-vat"]');
  await expect(unknown.locator('xpath=ancestor::article[1]')).not.toContainText('from hotel');
});

test('the chosen sort survives detail, navigation and reload of the same session; hotel removal falls back safely', async ({page}) => {
  await setup(page, {withHotel: true}); await open(page, '#places');
  await sortBox(page).selectOption('name');
  await page.locator('#library-results [data-open-id="s-dung"]').click();
  await expect(page.locator('#detail-title')).toHaveText('Dũng Quán');
  await page.locator('#close').click();
  await expect(sortBox(page)).toHaveValue('name');
  await expect(page.locator('#library-results [data-open-id="s-dung"]')).toBeFocused();
  await page.getByRole('navigation', {name: 'Main navigation'}).getByRole('button', {name: /^Discover/}).click();
  await page.getByRole('navigation', {name: 'Main navigation'}).getByRole('button', {name: /^Places/}).click();
  await expect(sortBox(page)).toHaveValue('name');
  await sortBox(page).selectOption('distance');
  await page.locator('#hotel-shortcut').click();
  await page.getByRole('button', {name: 'Remove hotel', exact: true}).click();
  await page.getByRole('navigation', {name: 'Main navigation'}).getByRole('button', {name: /^Places/}).click();
  await expect(sortBox(page)).toHaveValue('recommended');
  expect(await optionLabels(sortBox(page))).toEqual(['Recommended', 'A–Z']);
});

test('dish recommendations share the same three orders and Discover can sort dishes A–Z', async ({page}) => {
  await setup(page, {withHotel: true}); await open(page, '#dish/mi-quang');
  await page.locator('#dish-tab-places').click();
  const select = page.locator('#dish-place-sort');
  expect(await optionLabels(select)).toEqual(['Recommended', 'A–Z', 'Nearest to my hotel']);
  await select.selectOption('name');
  const names = await page.locator('#where-to-try > *').evaluateAll(nodes => nodes.map(n => n.querySelector('.place-group-copy strong, .place-info strong').textContent));
  expect(names).toEqual(['An Nhiên', 'Ăn Vặt', 'Dũng Quán', 'Đồng Quán', 'Zeta Kitchen']);
  await page.locator('#close').click();
  await open(page, '#discover');
  const dishSort = page.getByRole('combobox', {name: 'Sort dishes', exact: true});
  await dishSort.selectOption('name');
  const titles = await page.locator('#discover .card h3').allTextContents();
  expect(titles).toEqual([...titles].sort(new Intl.Collator('vi', {numeric: true}).compare));
  await expect(dishSort).toBeFocused();
});

test('the map uses the same orders, keeps physical branches and lists unmapped places last by distance', async ({page}) => {
  await setup(page, {withHotel: true}); await open(page, '#map');
  await page.locator('.map-more-filters > summary').click();
  const sort = page.getByRole('combobox', {name: 'Sort places', exact: true});
  expect(await optionLabels(sort)).toEqual(['Recommended', 'A–Z', 'Nearest to my hotel']);
  const rows = () => page.locator('#map-rows .map-place-row strong').allTextContents();
  await sort.selectOption('name');
  expect(await rows()).toEqual(['An Nhiên', 'Ăn Vặt', 'Dũng Quán', 'Đồng Quán', 'Zeta Kitchen – Alpha', 'Zeta Kitchen – Beta', 'Zeta Kitchen – Gamma']);
  await sort.selectOption('distance');
  expect(await rows()).toEqual(['Zeta Kitchen – Beta', 'An Nhiên', 'Dũng Quán', 'Zeta Kitchen – Alpha', 'Đồng Quán', 'Ăn Vặt', 'Zeta Kitchen – Gamma']);
});

for (const width of [320, 390, 768, 1366]) {
  test('sort controls are compact, reachable by keyboard and do not overflow at ' + width, async ({page}) => {
    await page.setViewportSize({width, height: width < 700 ? 800 : 768});
    await setup(page, {withHotel: true}); await open(page, '#places');
    const select = sortBox(page);
    const box = await select.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(43.9);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await select.focus();
    await page.keyboard.press('ArrowDown');
    await expect(select).toHaveValue('name');
    await open(page, '#discover');
    const dishes = page.getByRole('combobox', {name: 'Sort dishes', exact: true});
    expect((await dishes.boundingBox()).height).toBeGreaterThanOrEqual(43.9);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
