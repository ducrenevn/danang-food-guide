const {test, expect} = require('@playwright/test');
const dishes = require('../../data/dishes.json');
const places = require('../../data/places.json');
const joins = require('../../data/dish-places.json');
const photos = require('../../pilot/photos.json');
const core = require('../../pilot/core.js');
async function open(page, hash) {
  await page.goto('/pilot/' + hash);
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#load-error')).toBeHidden();
}
for (const width of [390,1366]) {
  test('integrated catalogue and text-only venue profiles at ' + width, async ({page}) => {
    await page.setViewportSize({width,height:width===390?844:768});
    const errors=[]; page.on('pageerror', error=>errors.push(error.message));
    await open(page,'#discover');
    await expect(page.locator('#discover .card')).toHaveCount(dishes.filter(x=>x.status==='verified').length);
    await page.locator('#discover [data-open-id="com-tam"]').click();
    await expect(page.locator('#detail-title')).toHaveText('Cơm tấm');
    await expect(page.locator('#dish-panel-discover')).toContainText('point to the things you want');
    await page.locator('#dish-tab-menu').click();
    await expect(page.locator('#dish-panel-menu')).toContainText('Cơm tấm sườn');
    await page.locator('#detail-actions .primary').click();
    await expect(page.locator('#where-to-try [data-open-id="com-tam-kim-ngan-2"]')).toBeVisible();
    await page.locator('#close').click();
    await expect(page.locator('#detail')).toBeHidden();
    await open(page,'#places');
    await expect(page.locator('#library')).toBeVisible();
    await expect(page.locator('#library .place-thumb')).toHaveCount(0);
    const yen = page.locator('#library .place-group').filter({hasText:'Yen Yakiniku'});
    await expect(yen.locator('summary')).toContainText('4 locations');
    await yen.locator('summary').click();
    await expect(yen.locator('[data-open-id]')).toHaveCount(4);
    await yen.locator('[data-open-id="yen-yakiniku-tran-quoc-toan"]').click();
    await expect(page.locator('#detail-title')).toContainText('Yen Yakiniku');
    await expect(page.locator('#detail .detail-hero--text-only')).toBeVisible();
    await expect(page.locator('#detail .detail-hero-media')).toHaveCount(0);
    await expect(page.locator('#detail-body img')).toHaveCount(0);
    await expect(page.locator('#detail-body')).toContainText('299k');
    await page.locator('#close').click();
    await expect(page.locator('#detail')).toBeHidden();
    await open(page,'#places/place/vietnom-local-eatery-da-nang');
    await expect(page.locator('#detail-title')).toHaveText('Vietnom Local Eatery');
    await expect(page.locator('#detail-body')).toContainText('Deaf');
    await expect(page.locator('#detail-body img')).toHaveCount(0);
    await expect(page.locator('#detail .detail-hero--text-only')).toBeVisible();
    await open(page,'#dish/mi-quang');
    await expect(page.locator('#detail-title')).toHaveText('Mì Quảng');
    await expect(page.locator('#detail .detail-hero-media img')).toBeVisible();
    await expect(page.locator('#detail .image-credit-button')).toHaveText('AI illustration');
    expect(errors).toEqual([]);
  });
}
test('expanded catalogue retains physical places and source-backed map counts', async ({page}) => {
  expect(dishes).toHaveLength(91);
  const newDishIds = ["banh-trang-kep","mit-tron","oc-hut","sua-chua-muoi","goi-ca-nam-o","banh-can","bun-rieu","be-thui-cau-mong","ca-nuc-cuon-banh-trang","banh-bao-banh-vac","kem-flan","chuoi-chien","khoai-lang-chien","banh-ca-taiyaki","cut-lon-xao-me","sua-dau-nanh","goi-cuon","bo-la-lot","com-hen","pha-lau-tron","banh-tieu","banh-cam","banh-trang-tron","ca-vien-chien","tau-hu","banh-kho-me","cha-bo-da-nang","banh-bao","bun-dau-mam-tom","banh-hoi","do-nuong","chan-ga-nuong","ca-duoi-nuong","bap-xao","goi-bo-kho","trung-vit-lon","tre","sua-bap","nuoc-sam","tra-da","banh-uot"];
  for (const id of newDishIds) expect(dishes.find(d => d.id === id && d.status === 'verified')).toBeTruthy();
  for (const id of newDishIds) expect(photos[id]).toBeUndefined();
  expect(places).toHaveLength(90);
  expect(joins).toHaveLength(107);
  expect(Object.keys(photos)).toHaveLength(43);
  expect(Object.keys(photos).sort()).toEqual(dishes.filter(d => d.status === 'verified' && d.drinkKind !== 'everyday' && !newDishIds.includes(d.id)).map(d => d.id).sort());
  for (const [id, photo] of Object.entries(photos)) {
    expect(photo.src480).toBe('../images/food/' + id + '-480.webp');
    expect(photo.src960).toBe('../images/food/' + id + '-960.webp');
  }
  expect(places.filter(p=>p.recommendationType==='personal')).toHaveLength(6);
  expect(core.groupPlaces(places).filter(x=>x.rows.length>1).map(x=>x.rows.length).sort()).toEqual([3,4,4]);
  expect(places.every(p=>!p.image)).toBe(true);
  await open(page,'#map');
  await expect(page.locator('#map-rows .map-place-row')).toHaveCount(90);
  await expect(page.locator('.guide-marker')).toHaveCount(places.filter(p => p.coordinates).length);
});

test('actual drinks venues are discoverable without artificial dish links', async ({page}) => {
  const ids=['east-west-brewing-beachfront','the-roof-da-nang','bar-do-yeu-hoang-van-thu'];
  expect(places.filter(p=>p.kind==='drinks').map(p=>p.id).sort()).toEqual(ids.slice().sort());
  expect(joins.filter(j=>ids.includes(j.placeId))).toHaveLength(0);
  await open(page,'#discover');
  await page.getByLabel('Help me choose').click();
  await page.getByRole('button',{name:'Evening drinks',exact:true}).click();
  await expect(page.locator('#library-results [data-open-id]')).toHaveCount(3);
  for (const id of ids) await expect(page.locator('#library-results [data-open-id="'+id+'"]')).toBeVisible();
  await page.locator('#library-results [data-open-id="the-roof-da-nang"]').click();
  await expect(page.locator('#detail .detail-hero--text-only')).toBeVisible();
  await expect(page.locator('#detail-body img')).toHaveCount(0);
  await expect(page.locator('#detail-body')).toContainText('Third floor');
  await expect(page.locator('#detail-body')).toContainText('Reported opening hours');
  await expect(page.locator('#detail-body')).toContainText('80k');
  await expect(page.locator('#detail-body .order-dishes')).toHaveCount(0);
});

for (const width of [320, 1366]) {
  test('grouped pho menu is compact, keyboard accessible and copyable at ' + width, async ({page}) => {
    await page.setViewportSize({width,height:width===320?700:768});
    await page.addInitScript(() => Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(new Error('Blocked'))}}));
    await open(page,'#dish/pho-bo');
    await page.locator('#dish-tab-menu').click();
    const panel=page.locator('#dish-panel-menu');
    const groups=panel.locator('.menu-option-group');
    await expect(groups).toHaveCount(3);
    await expect(groups.locator('summary .menu-group-title')).toHaveText(['Beef · Phở bò','Chicken · Phở gà','Mixed beef & house specials']);
    await expect(panel.locator('.menu-option-group[open]')).toHaveCount(0);
    await expect(groups.locator('.menu-term')).toHaveCount(14);
    const chicken=groups.nth(1);
    await chicken.locator('summary').focus();
    await chicken.locator('summary').press('Enter');
    await expect(chicken).toHaveJSProperty('open',true);
    await expect(chicken.getByText('Phở ức gà',{exact:true})).toBeVisible();
    await expect(chicken.getByText('Phở đùi gà',{exact:true})).toBeVisible();
    await chicken.getByRole('button',{name:'Copy Phở ức gà',exact:true}).click();
    await expect(chicken.locator('.copy-fallback')).toHaveValue('Phở ức gà');
    await groups.nth(0).locator('summary').click();
    await expect(groups.nth(0).getByText('Phở bò viên',{exact:true})).toBeVisible();
    await groups.nth(2).locator('summary').click();
    await expect(groups.nth(2).getByText('Phở đặc biệt',{exact:true})).toBeVisible();
    await expect(panel.locator('.menu-reference-group')).toHaveCount(1);
    expect(await page.locator('#detail-body').evaluate(n=>n.scrollWidth<=n.clientWidth+1)).toBe(true);
  });
}
test('only selected rich menus receive editorial groups; short menus remain simple',async({page})=>{
  const guides=require('../../data/dish-guides.json');
  for(const [id,count,groupCount] of [['com-tam',15,3],['bun-bo-hue',8,3],['chao',8,3],['che',12,4]]) {
    await open(page,'#dish/'+id);
    await page.locator('#dish-tab-menu').click();
    const panel=page.locator('#dish-panel-menu');
    await expect(panel.locator('.menu-option-group')).toHaveCount(groupCount);
    await expect(panel.locator('.menu-option-group .menu-term')).toHaveCount(count);
    await expect(panel.locator('.menu-option-group[open]')).toHaveCount(0);
    expect(guides.dishes[id].menu.options.every(o=>o.group)).toBe(true);
  }
  await open(page,'#dish/mi-quang');
  await page.locator('#dish-tab-menu').click();
  await expect(page.locator('#dish-panel-menu .menu-option-group')).toHaveCount(0);
  await expect(page.locator('#dish-panel-menu .menu-terms').first().locator('.menu-term')).toHaveCount(7);
});


test('same-building venues remain individually reachable and map previews have no dish images', async ({page}) => {
  await page.setViewportSize({width:1366,height:768});
  await open(page,'#map');
  await expect(page.locator('.guide-marker')).toHaveCount(places.filter(p=>p.coordinates).length);
  const east=places.find(p=>p.id==='east-west-brewing-beachfront');
  const roof=places.find(p=>p.id==='the-roof-da-nang');
  expect(east.coordinates).toEqual(roof.coordinates);
  await expect(page.locator('#venue-coordinate-credit')).toContainText('OpenStreetMap');
  await page.locator('[data-pin="east-west-brewing-beachfront"]').press('Enter');
  await expect(page.locator('#compact')).toBeVisible();
  await expect(page.locator('#compact h3')).toContainText('East West Brewing');
  await page.locator('#compact .same-location-choices').getByRole('button',{name:"The Roof – Đà Nẵng",exact:true}).click();
  await expect(page.locator('#compact h3')).toContainText('The Roof');
  await page.locator('#compact').getByRole('button',{name:'Details',exact:true}).click();
  await expect(page.locator('#detail-body')).toContainText('Third floor');
  await expect(page.locator('#detail-body')).toContainText('Building-level pin');
  await open(page,'#map');
  await expect(page.locator('.guide-marker')).toHaveCount(places.filter(p=>p.coordinates).length);
  await page.locator('[data-pin="co-sau"]').press('Enter');
  await expect(page.locator('#compact')).toBeVisible();
  await expect(page.locator('#compact img, #compact .compact-thumb')).toHaveCount(0);
});

test('regional menu additions retain existing choices and are searchable', async ({page}) => {
  const guide = require('../../data/dish-guides.json').dishes;
  expect(guide['banh-canh'].menu.options.map(o => o.label)).toEqual(['Bánh canh cá lóc','Bánh canh chả cá','Bánh canh chả cua','Bánh canh ruộng']);
  expect(guide['mi-quang'].menu.options.map(o => o.label)).toEqual(['Mì Quảng gà','Mì Quảng tôm thịt','Mì Quảng cá','Mì Quảng ếch','Mì Quảng sứa','Mì Quảng chay','Mì Quảng đặc biệt']);
  await open(page,'#discover');
  const search = page.getByRole('searchbox',{name:'Search dishes'});
  for (const [q,id] of [['bánh canh ruộng','banh-canh'],['mì quảng sứa','mi-quang'],['bánh tráng cuốn bơ','banh-trang-tron']]) {
    await search.fill(q);
    await expect(page.locator('#discover [data-open-id="'+id+'"]')).toBeVisible();
  }
  await open(page,'#dish/banh-canh');
  await page.locator('#dish-tab-menu').click();
  await expect(page.locator('#dish-panel-menu')).toContainText('Bánh canh ruộng');
});

test('editorial collections follow regional and occasion tags, with curated first dishes', async ({page}) => {
  await open(page,'#discover');
  await expect(page.locator('#discover .card').first().locator('[data-open-id]')).toHaveAttribute('data-open-id','mi-quang');
  await page.getByRole('button',{name:'Local essentials',exact:true}).click();
  for (const id of ['mi-quang','banh-trang-thit-heo','goi-ca-nam-o','banh-trang-kep']) await expect(page.locator('#discover [data-open-id="'+id+'"]')).toBeVisible();
  for (const id of ['xoi-ga','bun-ga','bun-rieu','korean-bbq']) await expect(page.locator('#discover [data-open-id="'+id+'"]')).toHaveCount(0);
  await page.getByRole('button',{name:'Small bites',exact:true}).click();
  await expect(page.locator('#discover [data-open-id="oc-hut"]')).toBeVisible();
  await expect(page.locator('#discover [data-open-id="tra-da"]')).toHaveCount(0);
  await open(page,'#dish/com-chay');
  await page.locator('#dish-tab-menu').click();
  const groups=page.locator('#dish-panel-menu .menu-option-group');
  await expect(groups).toHaveCount(2);
  await expect(groups.locator('.menu-group-title')).toHaveText(['Rice & shared dishes','Noodles & rolls']);
  await groups.nth(1).locator('summary').click();
  await expect(groups.nth(1)).toContainText('Phở chay');
});
