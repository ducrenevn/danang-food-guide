const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'pilot/map.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'pilot/hotel.js'), 'utf8');

function app(seed = {}) {
  const memory = new Map(Object.entries(seed));
  const events = [];
  const listeners = {};
  const context = vm.createContext({
    GuideCore: require('../pilot/core.js'),
    URL, URLSearchParams, console, setTimeout, clearTimeout,
    CustomEvent: class CustomEvent { constructor(type) { this.type = type; } },
    localStorage: {
      getItem(key) { return memory.get(key) ?? null; },
      setItem(key, value) { memory.set(key, value); },
    },
    window: {
      addEventListener(type, fn) { listeners[type] = fn; },
      dispatchEvent(event) { events.push(event); },
    },
    $() { return null; },
    S: {places: [], dishes: [], joins: [], view: 'discover'},
    labels: {'hai-chau': 'City centre · Hải Châu', 'son-tra': 'Sơn Trà'},
    norm: value => String(value ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/-/g, ' ').trim(),
    eligiblePlace: p => p.status === 'verified',
  });
  context.dish = id => context.S.dishes.find(d => d.id === id);
  context.place = id => context.S.places.find(p => p.id === id);
  vm.runInContext(source, context);
  return {
    context, memory, events, listeners,
    run(code) { return vm.runInContext(code, context); },
    json(code) { return JSON.parse(JSON.stringify(vm.runInContext(code, context))); },
  };
}

const hotel = {name: 'A place to stay', lat: 16.06, lng: 108.24};
const pin = {lat: 16.07, lng: 108.24};

test('map pins require explicit provenance and valid in-area numeric coordinates', () => {
  const x = app();
  x.context.record = {coordinates: pin};
  assert.equal(x.run('mapPosition(record)'), null);
  x.context.record.coordinateSource = {kind: 'owner', checkedAt: '2026-12-10'};
  assert.deepEqual(x.json('mapPosition(record)'), {latlng: [16.07, 108.24], approx: false});
  for (const invalid of [{lat: '16.07', lng: 108.24}, {lat: NaN, lng: 108.24}, {lat: 40, lng: 108.24}, {lat: 16.07, lng: Infinity}]) {
    x.context.record.coordinates = invalid;
    assert.equal(x.run('mapPosition(record)'), null);
  }
  assert.equal(x.run('mapPosition(null)'), null);
});

test('hotel import reads numeric pairs and Google Maps coordinates without fetching', () => {
  const x = app();
  const examples = [
    '16.06, 108.24',
    ' 16.06000 , 108.24000 ',
    'https://www.google.com/maps/search/?api=1&query=16.06%2C108.24',
    'https://maps.google.com/?q=16.06,108.24',
    'https://www.google.com/maps/@16.06,108.24,17z',
    'https://www.google.com/maps/place/My+hotel/@16.08,108.25,17z/data=!3d16.06!4d108.24',
    'https://www.google.com/maps/dir/?api=1&destination=16.06%2C108.24',
  ];
  for (const input of examples) {
    x.context.input = input;
    assert.deepEqual(x.json('parseHotelLocation(input)'), {lat: 16.06, lng: 108.24}, input);
  }
});

test('hotel import rejects ambiguous short links, non-Google links, credentials and out-of-area locations', () => {
  const x = app();
  for (const input of [
    '', '16.06', '108.24,16.06', '1e1,108.24', '16.06,108.24,17',
    'https://maps.app.goo.gl/abc', 'https://example.com/@16.06,108.24,17z',
    'https://www.google.com.evil.example/maps/@16.06,108.24,17z',
    'javascript:alert(1)', 'https://name:secret@google.com/maps/@16.06,108.24,17z',
    'https://www.google.com/maps/@91,108.24,17z',
    'https://www.google.com/maps/place/Example', 'NaN,108.24',
  ]) {
    x.context.input = input;
    assert.equal(x.run('parseHotelLocation(input)'), null, input);
  }
});

test('hotel import identifies camera-centre links separately from place pins', () => {
  const x = app();
  x.context.input = 'https://www.google.com/maps/@16.06,108.24,17z';
  assert.equal(x.run('hotelLocationIsViewport(input)'), true);
  x.context.input = 'https://www.google.com/maps/place/Hotel/@16.08,108.25,17z/data=!3d16.06!4d108.24';
  assert.equal(x.run('hotelLocationIsViewport(input)'), false);
  x.context.input = 'https://www.google.com/maps/@16.08,108.25,17z?query=16.06%2C108.24';
  assert.equal(x.run('hotelLocationIsViewport(input)'), false);
  x.context.input = '16.06,108.24';
  assert.equal(x.run('hotelLocationIsViewport(input)'), false);
});

test('hotel restoration strips unexpected keys and rejects malformed data', () => {
  const x = app({'taste-hotel': JSON.stringify({...hotel, visitor: 'private', __extra: '<script>'})});
  x.run('restoreHotel()');
  assert.deepEqual(x.json('hotel'), hotel);
  x.memory.set('taste-hotel', '{broken');
  x.run('restoreHotel()');
  assert.equal(x.run('hotel'), null);
  x.memory.set('taste-hotel', JSON.stringify({...hotel, lat: '16.06'}));
  x.run('restoreHotel()');
  assert.equal(x.run('hotel'), null);
});

test('saving compares both coordinates as well as the name', () => {
  const x = app({'taste-hotel': JSON.stringify(hotel)});
  x.context.next = {...hotel, lat: 16.08};
  x.context.localStorage.setItem = () => {}; // A storage facade that silently refuses writes.
  assert.equal(x.run('writeHotelStorage(next)'), false);
  x.context.next = {...hotel, lng: 108.25};
  assert.equal(x.run('writeHotelStorage(next)'), false);
  x.context.next = {...hotel, name: 'A different hotel'};
  assert.equal(x.run('writeHotelStorage(next)'), false);
});

test('blocked storage does not pretend save or removal succeeded', () => {
  const x = app({'taste-hotel': JSON.stringify(hotel)});
  x.context.localStorage.setItem = () => { throw new Error('denied'); };
  x.context.next = hotel;
  assert.equal(x.run('writeHotelStorage(next)'), false);
  assert.equal(x.run('writeHotelStorage(null)'), false);
  x.context.localStorage.getItem = () => { throw new Error('denied'); };
  assert.doesNotThrow(() => x.run('restoreHotel()'));
  assert.equal(x.run('hotel'), null);
  assert.equal(x.run('hotelSessionOnly'), true);
});

test('successful hotel save and removal persist only the accommodation record', () => {
  const x = app();
  x.context.next = hotel;
  assert.equal(x.run('writeHotelStorage(next)'), true);
  assert.deepEqual(JSON.parse(x.memory.get('taste-hotel')), hotel);
  assert.equal(x.run('writeHotelStorage(null)'), true);
  assert.equal(x.memory.get('taste-hotel'), 'null');
});

test('distance requires a hotel and a sourced map pin and is explicitly straight-line', () => {
  const x = app({'taste-hotel': JSON.stringify(hotel)});
  x.context.p = {coordinates: pin, coordinateSource: {kind: 'published'}};
  assert.equal(x.run('hotelDistance(p)'), null);
  x.run('restoreHotel()');
  assert.ok(Math.abs(x.run('hotelDistance(p)') - 1.11195) < .001);
  assert.match(x.run('hotelDistanceLabel(p)'), /^1\.1 km from hotel · straight line$/);
  x.context.p.coordinates = {...hotel};
  assert.match(x.run('hotelDistanceLabel(p)'), /^Under 50 m/);
  delete x.context.p.coordinateSource;
  assert.equal(x.run('hotelDistance(p)'), null);
});

test('map filters match linked English/Vietnamese dish names and area without leaking drafts', () => {
  const x = app();
  x.context.S.dishes = [{id: 'mi-quang', name: 'Mì Quảng', englishName: 'Quảng noodles'}, {id: 'banh-mi', name: 'Bánh mì', englishName: 'Baguette'}];
  x.context.S.places = [
    {id: 'a', name: 'Quê Xưa', status: 'verified', area: 'hai-chau'},
    {id: 'b', name: 'Bakery', status: 'verified', area: 'son-tra'},
    {id: 'draft', name: 'Draft bakery', status: 'draft', area: 'son-tra'},
  ];
  x.context.S.joins = [{placeId: 'a', dishId: 'mi-quang'}, {placeId: 'b', dishId: 'banh-mi'}, {placeId: 'draft', dishId: 'banh-mi'}];
  x.context.S.mapQuery = 'mi quang';
  assert.deepEqual(x.json('mapList().map(p => p.id)'), ['a']);
  x.context.S.mapQuery = 'baguette';
  assert.deepEqual(x.json('mapList().map(p => p.id)'), ['b']);
  x.context.S.mapQuery = ''; x.context.S.mapArea = 'hai-chau';
  assert.deepEqual(x.json('mapList().map(p => p.id)'), ['a']);
  x.context.S.mapArea = ''; x.context.S.mapDish = 'banh-mi';
  assert.deepEqual(x.json('mapList().map(p => p.id)'), ['b']);
});

test('near-hotel sorting puts missing pins last and does not change canonical order', () => {
  const x = app({'taste-hotel': JSON.stringify(hotel)});
  x.run('restoreHotel()');
  x.context.S.places = [
    {id: 'far', name: 'Far', status: 'verified', coordinates: {lat: 16.10, lng: 108.24}, coordinateSource: 'publisher'},
    {id: 'unknown', name: 'Unknown', status: 'verified'},
    {id: 'close', name: 'Close', status: 'verified', coordinates: {lat: 16.061, lng: 108.24}, coordinateSource: 'owner'},
  ];
  x.context.S.mapSort = 'distance';
  assert.deepEqual(x.json('mapList().map(p => p.id)'), ['close', 'far', 'unknown']);
  assert.deepEqual(x.context.S.places.map(p => p.id), ['far', 'unknown', 'close']);
});

test('hotel changes from another tab synchronize and unrelated storage events do nothing', () => {
  const x = app();
  x.listeners.storage({key: 'unrelated', newValue: JSON.stringify(hotel)});
  assert.equal(x.run('hotel'), null);
  x.listeners.storage({key: 'taste-hotel', newValue: JSON.stringify({...hotel, secret: 'ignored'})});
  assert.deepEqual(x.json('hotel'), hotel);
  assert.equal(x.events.at(-1).type, 'taste:hotel-change');
  x.listeners.storage({key: null, newValue: null});
  assert.equal(x.run('hotel'), null);
});

test('vendored map runtime and stylesheet match upstream integrity values', () => {
  for (const [filename, hash] of [
    ['leaflet.js', '20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='],
    ['leaflet.css', 'p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='],
  ]) {
    const data = fs.readFileSync(path.join(root, 'pilot/vendor/leaflet', filename));
    assert.equal(crypto.createHash('sha256').update(data).digest('base64'), hash);
  }
});
