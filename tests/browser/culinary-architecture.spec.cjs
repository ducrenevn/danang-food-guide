const { test, expect } = require('@playwright/test');
const {useAcceptedFixture} = require('./accepted-fixture.cjs');
test.beforeEach(async ({page}) => useAcceptedFixture(page));
const baseDishes = require('../fixtures/accepted-20261210/dishes.json');
const basePlaces = require('../fixtures/accepted-20261210/places.json');
const baseJoins = require('../fixtures/accepted-20261210/dish-places.json');
const baseGuides = require('../fixtures/accepted-20261210/dish-guides.json');
const photos = require('../../pilot/photos.json');
const tile = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
const evidence = { verifiedAt:'2026-12-11', sources:[{url:'https://example.com/synthetic',checkedAt:'2026-12-11',note:'Synthetic regression evidence only'}] };
const coordinateSource = {url:'https://example.com/synthetic-pin',checkedAt:'2026-12-11',note:'Synthetic test pin'};
const brandGroup = {id:'fixture-brand',name:'Fixture Brand'};
const hotel = {name:'Synthetic hotel',lat:16.06,lng:108.24};
const makePlace = (id,name,area,extra={}) => ({
  id,name,area,address:id + ' synthetic address',description:'Synthetic test listing',
  kind:'food',cuisine:'vietnamese',mealTimes:['lunch'],status:'verified',
  recommendationType:'researched',...evidence,...extra
});
const branches = [
  makePlace('fixture-near','Fixture East','son-tra',{brandGroup,coordinates:{lat:16.061,lng:108.24},coordinateSource}),
  makePlace('fixture-far','Fixture Centre','hai-chau',{brandGroup,coordinates:{lat:16.10,lng:108.24},coordinateSource,recommendationType:'personal',ownerFavourite:true}),
  makePlace('fixture-unknown','Fixture Address','ngu-hanh-son',{brandGroup}),
  makePlace('fixture-other','Fixture Other Menu','my-khe',{brandGroup,coordinates:{lat:16.062,lng:108.24},coordinateSource}),
  makePlace('fixture-draft','Fixture Draft','son-tra',{brandGroup,status:'draft',coordinates:{lat:16.0601,lng:108.24},coordinateSource}),
  makePlace('fixture-retired','Fixture Retired','son-tra',{brandGroup,status:'retired'}),
];
const drink = makePlace('fixture-drinks','Fixture Evening Venue','an-thuong',{
  kind:'drinks',cuisine:undefined,description:'A synthetic venue for evening drinks',mealTimes:['late-night'],
  openingHours:'Tue–Sun 18:00–23:30 (synthetic)',mealTimesBasis:'Suggested evening visits, not opening status.',
  orderNote:'Synthetic drinks menu note',coordinates:{lat:16.05,lng:108.245},coordinateSource
});
const join = (dishId,placeId,orderNote) => ({dishId,placeId,orderNote,...evidence});
async function fixture(page, {withHotel=false,embedded=false} = {}) {
  const dishes = structuredClone(baseDishes);
  // Model the proposed family rename without importing the culinary branch.
  const pho = dishes.find(d=>d.id==='pho-bo');
  Object.assign(pho,{name:'Phở',englishName:'Vietnamese noodle soup',description:'Beef and chicken phở'});
  dishes.push({id:'fixture-draft-dish',name:'Fixture Draft Dish',status:'draft',description:'Excluded from the visitor catalogue'});
  const guides=structuredClone(baseGuides);
  guides.dishes['pho-bo'].menu.options.unshift({label:'Phở gà',termIds:['ga']});
  guides.dishes['fixture-draft-dish']={discoveryNote:'Excluded synthetic guidance'};
  const places = [...basePlaces,...branches,drink,{...drink,id:'fixture-draft-drinks',status:'draft',name:'Fixture Draft Drinks'}];
  const joins=[...baseJoins,
    ...branches.map(p=>join(p.id==='fixture-other'?'banh-mi':'mi-quang',p.id,'Order note for '+p.id)),
    join('fixture-draft-dish','fixture-near','Excluded draft association')];
  if(withHotel) await page.addInitScript(value=>localStorage.setItem('taste-hotel',JSON.stringify(value)),hotel);
  if(embedded) await page.addInitScript(data=>{window.TASTE_PREVIEW_DATA=data;},[dishes,places,joins,photos,guides]);
  else {
    for(const [file,data] of Object.entries({'dishes':dishes,'places':places,'dish-places':joins,'dish-guides':guides}))
      await page.route('**/data/'+file+'.json',r=>r.fulfill({json:data}));
  }
  await page.route('https://**/*',r=>r.request().url().includes('tile.openstreetmap.org')?
    r.fulfill({contentType:'image/png',body:tile}):r.abort());
}
async function open(page,hash) {
  await page.goto('/pilot/'+hash);
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#load-error')).toBeHidden();
}
const nav = (page,name)=>page.getByRole('navigation',{name:'Main navigation'}).getByRole('button',{name:new RegExp('^'+name)}).click();
const groupIds = group=>group.locator('[data-open-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.openId));
const groupFor = (page,host)=>page.locator(host+' .place-group').filter({hasText:'Fixture Brand'});
const openBranch = (host,id)=>host.locator('[data-open-id="'+id+'"]');
test('grouped Places filter physical branches before grouping and preserve provenance and focus',async({page})=>{
  await fixture(page);
  await open(page,'#places');
  const search=page.getByRole('searchbox',{name:'Search places'});
  await search.fill('Fixture Brand');
  const group=groupFor(page,'#library');
  await expect(group).toHaveCount(1);
  await expect(group.locator('summary')).toContainText('4 locations');
  await expect(group.locator('summary')).not.toContainText('Closest');
  await expect(group.locator('summary')).not.toContainText('Personal');
  await expect(group.locator('.place-group-branches')).toBeHidden();
  await group.locator('summary').click();
  expect(await groupIds(group)).toEqual(['fixture-far','fixture-near','fixture-unknown','fixture-other']);
  await expect(group.locator('.place-row').filter({has:page.locator('[data-open-id="fixture-near"]')})).toContainText('Researched suggestion');
  const near=openBranch(group,'fixture-near');
  await near.click();
  await expect(page).toHaveURL(/#places\/place\/fixture-near$/);
  await expect(page.locator('#detail-title')).toHaveText('Fixture East');
  await expect(page.locator('#detail .detail-address')).toContainText('fixture-near synthetic address');
  await page.reload();
  await page.getByRole('button',{name:'Close details',exact:true}).click();
  // After reload the view has reset its search filter; the physical opener
  // must still be restored inside the correct expanded group.
  await expect(group).toHaveAttribute('open','');
  await expect(near).toBeFocused();
  await search.fill('Fixture Brand');
  await page.getByRole('combobox',{name:'Recommendation',exact:true}).selectOption('personal');
  await expect(group).toHaveCount(0);
  await expect(page.locator('#library .place-row')).toHaveCount(1);
  await expect(page.locator('#library .place-row')).toContainText('Fixture Centre');
  await page.getByRole('combobox',{name:'Recommendation',exact:true}).selectOption('');
  await page.getByRole('combobox',{name:'Neighbourhood',exact:true}).selectOption('son-tra');
  await expect(group).toHaveCount(0);
  await expect(page.locator('#library .place-row')).toHaveCount(1);
  await expect(page.locator('#library .place-row')).toContainText('fixture-near synthetic address');
});
for(const width of [320,1366]) {
  test('dish group uses eligible branch joins, hotel ordering and physical actions at '+width,async({page})=>{
    await page.setViewportSize({width,height:width===320?844:768});
    await fixture(page,{withHotel:true});
    await open(page,'#dish/mi-quang');
    await page.locator('#detail-actions .primary').click();
    const group=groupFor(page,'#where-to-try');
    await expect(group.locator('summary')).toContainText('3 locations');
    await expect(group.locator('summary')).toContainText('Closest mapped branch: Fixture East');
    await page.getByRole('combobox',{name:'Sort places',exact:true}).selectOption('distance');
    await group.locator('summary').click();
    expect(await groupIds(group)).toEqual(['fixture-near','fixture-far','fixture-unknown']);
    const near=openBranch(group,'fixture-near');
    const nearRow=group.locator('.place-row').filter({has:page.locator('[data-open-id="fixture-near"]')});
    const unknown=group.locator('.place-row').filter({has:page.locator('[data-open-id="fixture-unknown"]')});
    await expect(nearRow).toContainText('Order note for fixture-near');
    await expect(unknown).not.toContainText('from hotel');
    await expect(unknown.getByRole('button',{name:/on the city map/})).toHaveCount(0);
    const directions=await nearRow.getByRole('link',{name:/^Directions to /}).getAttribute('href');
    expect(new URL(directions).searchParams.get('destination')).toContain('fixture-near synthetic address');
    expect(await page.locator('#detail-body').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
    await near.click();
    await expect(page.locator('#detail-title')).toHaveText('Fixture East');
    await page.locator('#detail-back').click();
    await expect(group).toHaveAttribute('open','');
    await expect(near).toBeFocused();
    await expect(page.getByRole('combobox',{name:'Sort places',exact:true})).toHaveValue('distance');
    await nearRow.locator('[data-save="place:fixture-near"]').click();
    await expect(nearRow.locator('[data-save="place:fixture-near"]')).toHaveAttribute('aria-pressed','true');
    await page.locator('#close').click();
    await nav(page,'Saved');
    await expect(page.locator('#saved .place-row')).toHaveCount(1);
    await expect(openBranch(page.locator('#saved'),'fixture-near')).toBeVisible();
    expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('taste-saved')))).toEqual(['place:fixture-near']);
    await nav(page,'Map');
    await expect(page.locator('[data-pin="fixture-near"]')).toHaveCount(1);
    await expect(page.locator('[data-pin="fixture-far"]')).toHaveCount(1);
    await expect(page.locator('[data-pin="fixture-unknown"]')).toHaveCount(0);
    await expect(page.locator('#map-rows [data-place="fixture-unknown"]')).toContainText('Address only');
    await expect(page.locator('#map-rows [data-place="fixture-draft"]')).toHaveCount(0);
  });
}
test('standalone drinks need no food association; meal occasions are not hours',async({page})=>{
  await fixture(page,{embedded:true});
  await open(page,'#discover');
  await expect(page.locator('#discover [data-open-id="fixture-draft-dish"]')).toHaveCount(0);
  await page.getByRole('searchbox',{name:'Search dishes'}).fill('pho ga');
  await expect(page.locator('#discover [data-open-id="pho-bo"]')).toBeVisible();
  await page.getByText('Help me choose',{exact:true}).click();
  await page.getByRole('button',{name:/Evening drinks/}).click();
  const kind=page.getByRole('combobox',{name:'Venue type',exact:true});
  await expect(kind).toHaveValue('drinks');
  await expect(page.locator('#library .place-row')).toHaveCount(1);
  await page.getByRole('combobox',{name:'Good for',exact:true}).selectOption('late-night');
  await expect(page.locator('#library .place-row')).toHaveCount(1);
  await openBranch(page.locator('#library'),'fixture-drinks').click();
  await expect(page.locator('#detail-title')).toHaveText('Fixture Evening Venue');
  await expect(page.locator('#detail-body')).toContainText('Good for: Late night');
  await expect(page.locator('#detail-body')).toContainText('Reported opening hours');
  await expect(page.locator('#detail-body')).toContainText('not live availability');
  await expect(page.locator('#detail .detail-hero-media')).toHaveCount(0);
  await expect(page.locator('#detail .order-item')).toHaveCount(0);
  await page.locator('#detail .sources-notes summary').click();
  await expect(page.locator('#detail .sources-notes')).toContainText('Suggested evening visits, not opening status.');
  await page.locator('#detail-actions').getByRole('button',{name:'Show on city map',exact:true}).click();
  await expect(page).toHaveURL(/#map\/pin\/fixture-drinks$/);
  await expect(page.locator('[data-pin="fixture-drinks"].drinks-marker')).toHaveCount(1);
  await expect(page.locator('#compact')).toContainText('Drinks');
  await page.locator('.map-more-filters > summary').click();
  await page.getByRole('combobox',{name:'Venue type',exact:true}).selectOption('drinks');
  await expect(page.locator('#map-rows .map-place-row')).toHaveCount(1);
  await expect(page.locator('#map-rows [data-place="fixture-drinks"]')).toBeVisible();
});
test('new controls stay absent when no eligible drinks venues exist',async({page})=>{
  await open(page,'#places');
  await expect(page.getByRole('combobox',{name:'Venue type',exact:true})).toHaveCount(0);
  await expect(page.getByRole('combobox',{name:'Good for',exact:true}).locator('option[value="late-night"]')).toHaveCount(0);
  await expect(page.locator('#library .place-group')).toHaveCount(0);
});
