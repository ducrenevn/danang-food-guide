import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium, expect} from '@playwright/test';

const base = 'https://ducrenevn.github.io/danang-food-guide/';
const release = '70892cb640b3decf44419a16dd4046f66ea022be';
const hash = b => createHash('sha256').update(b).digest('hex');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function fetchAsset(path) {
  const response = await fetch(base + path + '?release=' + release, {cache:'no-store', signal:AbortSignal.timeout(15000)});
  assert.ok(response.url.startsWith(base), 'Unexpected redirect: ' + response.url);
  return {status:response.status, bytes:Buffer.from(await response.arrayBuffer())};
}
async function check(path) {
  const local = await fs.readFile(path);
  const live = await fetchAsset(path);
  assert.equal(live.status, 200, path);
  assert.equal(hash(live.bytes), hash(local), 'Hosted file differs: ' + path);
  console.log('MATCH', path, hash(local));
  return live.bytes;
}
let matched = false;
for (let i=0; i<18; i++) {
  try {
    const p = await fetchAsset('data/places.json');
    const h = await fetchAsset('pilot/index.html');
    matched = p.status===200 && h.status===200 && p.bytes.equals(await fs.readFile('data/places.json')) && h.bytes.equals(await fs.readFile('pilot/index.html'));
    if (matched) break;
  } catch(e) { console.log('Polling', e.message); }
  await wait(5000);
}
assert.ok(matched,'The expected release did not appear on Pages during the bounded check');
const assets = ['index.html','pilot/index.html','pilot/core.js','pilot/pilot.js','pilot/map.js','pilot/map.css','pilot/pilot.css','pilot/dishmap.js','pilot/hotel.js','pilot/navigation.js','pilot/basemap.js','pilot/photos.json','data/places.json','data/dishes.json','data/dish-places.json','data/dish-guides.json','data/taxonomy.json','pilot/vendor/leaflet/leaflet.js'];
for(const asset of assets) await check(asset);
const data = JSON.parse(await fs.readFile('data/places.json','utf8'));
const dishes = JSON.parse(await fs.readFile('data/dishes.json','utf8'));
const joins = JSON.parse(await fs.readFile('data/dish-places.json','utf8'));
const pins = data.filter(p=>p.coordinates);
assert.equal(data.length,90); assert.equal(dishes.length,50); assert.equal(joins.length,107); assert.equal(pins.length,38);
assert.ok([...data,...dishes].every(p=>p.status==='verified'));
assert.ok(pins.every(p=>/^https:\/\/www\.openstreetmap\.org\/(?:node|way)\/\d+$/.test(p.coordinateSource?.url)));
assert.equal(new Set(pins.map(p=>p.coordinateSource.url)).size,37);
console.log('CATALOGUE: 50 verified dishes, 90 verified places, 107 associations, 38 OSM pin records, 52 address-only');
for(const path of ['docs/DATA-CONTRACT.md','data/README.md','tests/fixtures/accepted-20261210/places.json','robots.txt','dist/pilot/index.html']) {
  const response=await fetchAsset(path);
  console.log('HOST BOUNDARY',path,response.status);
}
const browser=await chromium.launch({headless:true});
try {
  for(const viewport of [{width:1366,height:704},{width:320,height:640}]) {
    const page=await browser.newPage({viewport});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>localStorage.setItem('taste-hotel',JSON.stringify({name:'Synthetic smoke-check hotel',lat:16.0626,lng:108.2425})));
    const ready=async()=>{await expect(page.locator('#loading')).toBeHidden({timeout:30000});await expect(page.locator('#load-error')).toBeHidden();};
    await page.goto(base+'pilot/#dish/pho-bo',{waitUntil:'domcontentloaded'});
    await ready();
    await expect(page.locator('#detail')).toHaveJSProperty('open',true);
    await page.locator('#dish-tab-places').click();
    const map=page.locator('#detail').getByRole('button',{name:'Map view'});
    await map.focus(); await page.keyboard.press('Enter');
    await expect(map).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('[data-dish-pin]')).toHaveCount(4,{timeout:30000});
    const pin=page.locator('[data-dish-pin="pho-thin"]');
    await pin.focus(); await page.keyboard.press('Enter');
    const heading=page.locator('.dish-map-selected h4');
    await expect(heading).toBeFocused();
    assert.ok(await heading.evaluate(node=>{
      const b=node.getBoundingClientRect(),t=document.querySelector('.dish-tabs').getBoundingClientRect(),p=document.querySelector('#detail-body').getBoundingClientRect();
      return b.top>=Math.max(t.bottom,p.top)-1 && b.bottom<=p.bottom+1;
    }),'Selected heading not visible');
    await expect(page.locator('.dish-map-selected a[href*="google.com/maps/dir"]')).toHaveCount(1);
    await page.locator('.dish-map-selected').getByRole('button',{name:/^Details for/}).click();
    await page.locator('#detail-back').click();
    await expect(page.locator('#dish-tab-places')).toHaveAttribute('aria-selected','true');
    await expect(page.locator('[data-dish-pin="pho-thin"]')).toHaveAttribute('aria-pressed','true');
    await page.goto(base+'pilot/#dish/lau',{waitUntil:'domcontentloaded'});
    await ready();
    await page.locator('#dish-tab-places').click();
    await expect(page.locator('#dish-panel-places').getByRole('button',{name:'Map view'})).toHaveCount(0);
    await expect(page.locator('#where-to-try .place-row').getByRole('link',{name:'Directions'})).toHaveCount(3);
    await page.goto(base+'pilot/#map',{waitUntil:'domcontentloaded'});
    await ready();
    await expect(page.locator('[data-pin]')).toHaveCount(38,{timeout:30000});
    await expect(page.locator('#venue-coordinate-credit')).toContainText('OpenStreetMap');
    const mapState=await page.evaluate(()=>({pins:document.querySelectorAll('[data-pin]').length,vectorCanvases:document.querySelectorAll('#street-map .maplibregl-canvas').length,loadedRasterTiles:document.querySelectorAll('#street-map img.leaflet-tile-loaded').length}));
    console.log('HOSTED SMOKE',viewport,mapState,'pageerrors',errors);
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally { await browser.close(); }
console.log('HOSTED V1 VERIFICATION PASSED',release);
