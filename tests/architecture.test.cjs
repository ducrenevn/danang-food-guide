const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../pilot/core.js');
const evidence = {sources:[{url:'https://example.com/menu',checkedAt:'2026-12-11'}],verifiedAt:'2026-12-11'};
const brand = {id:'test-brand',name:'Test Brand'};
const branch = (id,status='verified',extra={})=>({id,name:id,kind:'food',status,recommendationType:'researched',brandGroup:brand,...extra});

test('public eligibility, links, guidance and photos share a single projection', () => {
  const dishes = [{id:'bo-ne',status:'draft'},{id:'new',status:'draft'},{id:'old',status:'retired'},{id:'tea',status:'verified'}];
  const places = [branch('a'),branch('b','draft'),branch('c','retired')];
  const joins = [
    {dishId:'bo-ne',placeId:'a',...evidence},
    {dishId:'new',placeId:'a',...evidence},
    {dishId:'tea',placeId:'b',...evidence},
    {dishId:'tea',placeId:'a'},
  ];
  const photos = {new:{},old:{},tea:{},'bo-ne':{}};
  const guides = {version:1,dishes:{tea:{menu:{options:[{label:'Tea',termIds:['tea']}]}},new:{menu:{vocabulary:['private']}}},terms:{tea:{vi:'trà',en:'tea'},private:{vi:'Hidden'}}};
  const p=core.publicCatalogue(dishes,places,joins,photos,guides);
  assert.deepEqual(p.dishes.map(x=>x.id),['bo-ne','tea']);
  assert.deepEqual(p.places.map(x=>x.id),['a']);
  assert.deepEqual(p.joins,[joins[0]]);
  assert.deepEqual(Object.keys(p.photos),['tea','bo-ne']);
  assert.deepEqual(Object.keys(p.guides.dishes),['tea']);
  assert.deepEqual(Object.keys(p.guides.terms),['tea']);
});
test('grouping never merges matching names without explicit IDs or changes branch identities',()=>{
  const a=branch('a'), b=branch('b'), independent=branch('independent','verified',{name:a.name,brandGroup:undefined});
  const groups=core.groupPlaces([a,independent,b]);
  assert.deepEqual(groups.map(g=>[g.key,g.rows.map(r=>r.id)]),[['brand:test-brand',['a','b']],['place:independent',['independent']]]);
  assert.equal(core.groupPlaces([b])[0].rows.length,1);
  assert.equal(groups[0].rows[0],a);
});
test('distance ordering is deterministic for unknown distances and uses closest mapped eligible branch',()=>{
  const a=branch('a'), b=branch('b'), c=branch('c'), d=branch('d','draft');
  const distance = r=>({a:5,b:null,c:1,d:0.1})[r.id];
  const visible=[a,b,c,d].filter(core.eligiblePlace).sort((x,y)=>core.distanceOrder(x,y,distance));
  assert.deepEqual(visible.map(r=>r.id),['c','a','b']);
  assert.equal(core.closestMapped(visible,distance),c);
  assert.equal(core.closestMapped([b],distance),null);
  assert.equal(core.distanceOrder(b,b,distance),0);
  assert.equal(core.groupPlaces(visible)[0].rows[0],c);
});
test('menu-family discovery does not infer a merchant serves every variation',()=>{
  const dish={id:'pho-bo',name:'Phở',englishName:'Vietnamese noodle soup',description:'Beef and chicken phở',status:'verified'};
  const guides={dishes:{'pho-bo':{menu:{options:[{label:'Phở gà',termIds:['ga']},{label:'Phở bò',termIds:['bo']}]} }},terms:{ga:{en:'chicken'},bo:{en:'beef'}}};
  const a={id:'a',name:'Beef shop',description:'Beef noodle soup',kind:'food',aliases:['Local alias']};
  const b={id:'b',name:'Chicken shop',orderNote:'Phở gà',kind:'food'};
  const joins=[{dishId:dish.id,placeId:'a'},{dishId:dish.id,placeId:'b'}];
  assert.ok(core.matchesDish('pho ga',dish,guides));
  assert.ok(core.matchesPlace('pho',a,[dish],joins,'',guides));
  assert.equal(core.matchesPlace('pho ga',a,[dish],joins,'',guides),false);
  assert.ok(core.matchesPlace('pho ga',b,[dish],joins,'',guides));
  assert.ok(core.matchesPlace('local alias',a,[dish],joins,'',guides));
});
test('drinks venues are searchable without dish associations and controls are conditional',()=>{
  const a=branch('a'), b={id:'b',name:'Evening venue',kind:'drinks',status:'verified'};
  assert.ok(core.matchesPlace('drinks',b,[],[]));
  assert.deepEqual(core.venueKindOptions([a,{...b,status:'draft'}]),[]);
  assert.deepEqual(core.venueKindOptions([a,b]),[['','All places'],['food','Food'],['drinks','Drinks']]);
});
