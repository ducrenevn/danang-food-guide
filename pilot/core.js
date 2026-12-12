'use strict';

// Side-effect-free helpers shared by the UI and the regression checks.
const GuideCore = (() => {
  function normalize(value) {
    return String(value ?? '').toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
  }
  const words = value => normalize(value).split(/[^a-z0-9]+/).filter(Boolean);
  function matches(query, values) {
    const haystack = words(values.flat(Infinity).filter(Boolean).join(' '));
    return words(query).every(word => haystack.some(value => value.startsWith(word)));
  }
  const phrase = value => words(value).join(' ');
  const eligibleDish = row => row?.status === 'verified' ||
    (row?.id === 'bo-ne' && row.status === 'draft');
  const eligiblePlace = row => row?.status === 'verified';
  // Bò né was already accepted as visible in the pilot. This is a single
  // transitional exception, not a general draft-preview mode. Remove it
  // after the culinary batch's promotion is independently accepted.
  function publicCatalogue(dishes, places, joins, photos = {}, guides = {}) {
    const ds = dishes.filter(eligibleDish), ps = places.filter(eligiblePlace);
    const dishIds = new Set(ds.map(d => d.id)), placeIds = new Set(ps.map(p => p.id));
    const links = joins.filter(j => dishIds.has(j.dishId) && placeIds.has(j.placeId) &&
      Array.isArray(j.sources) && j.sources.length > 0 && typeof j.verifiedAt === 'string');
    const publicPhotos = Object.fromEntries(Object.entries(photos || {}).filter(([id]) => dishIds.has(id)));
    const guideRows = guides?.version === 1 && guides.dishes && guides.terms ?
      Object.fromEntries(Object.entries(guides.dishes).filter(([id]) => dishIds.has(id))) : {};
    const usedTerms = new Set(Object.values(guideRows).flatMap(g => [
      ...(g.menu?.vocabulary || []), ...(g.menu?.options || []).flatMap(o => o.termIds || [])
    ]));
    const terms = Object.fromEntries(Object.entries(guides?.terms || {}).filter(([id]) => usedTerms.has(id)));
    return { dishes: ds, places: ps, joins: links, photos: publicPhotos,
      guides: { version: 1, dishes: guideRows, terms } };
  }
  function matchesDish(query, row, guides = {}) {
    const values = [row.name, row.englishName, row.description, row.tip, row.type, row.region, row.mealTimes, row.aliases];
    if (matches(query, values)) return true;
    if (phrase(query) === phrase(row.id)) return true;
    return (guides.dishes?.[row.id]?.menu?.options || []).some(o =>
      matches(query, [o.label, (o.termIds || []).map(id => guides.terms?.[id]?.en)]));
  }
  function matchesPlace(query, row, dishes, joins, areaLabel = '', guides = {}) {
    const q = phrase(query);
    const linkedJoins = joins.filter(j => j.placeId === row.id);
    const linked = linkedJoins.map(j => dishes.find(d => d.id === j.dishId)).filter(Boolean);
    const family = dishes.filter(d => [d.name, d.englishName].some(value => phrase(value) === q));
    if (q && family.length) return linked.some(d => family.some(match => match.id === d.id));
    const branchText = [row.name, row.aliases, row.description, row.orderNote, linkedJoins.map(j => j.orderNote)];
    // General menu knowledge is not merchant availability.
    const variants = dishes.filter(d => q.startsWith(phrase(d.name) + ' ') &&
      (guides.dishes?.[d.id]?.menu?.options || []).some(o => phrase(o.label) === q));
    if (q && variants.length) return linked.some(d => variants.some(v => v.id === d.id)) &&
      branchText.flat(Infinity).some(value => (' ' + phrase(value) + ' ').includes(' ' + q + ' '));
    const byId = dishes.filter(d => [d.id, ...(d.aliases || [])].some(value => phrase(value) === q));
    if (q && byId.length) return linked.some(d => byId.some(match => match.id === d.id));
    return matches(query, [branchText, row.address, row.area, row.cuisine, row.kind, row.brandGroup?.name, row.mealTimes, areaLabel,
      row.kind === 'drinks' ? 'drinks beverages' : '',
      row.recommendationType === 'personal' ? 'personal pick favourite' : row.recommendationType === 'researched' ? 'researched' : '',
      linked.map(d => [d.name, d.englishName])]);
  }
  function recommendationOrder(a, b) {
    return Number(!!b.ownerFavourite) - Number(!!a.ownerFavourite) ||
      Number(b.recommendationType === 'personal') - Number(a.recommendationType === 'personal');
  }
  function distanceOrder(a, b, distanceFor) {
    const x = distanceFor(a), y = distanceFor(b);
    const knownX = Number.isFinite(x), knownY = Number.isFinite(y);
    return knownX && knownY ? x - y : Number(knownY) - Number(knownX);
  }
  // One locale-aware ordering shared by every list. Vietnamese diacritics sort
  // as a Vietnamese reader expects; ties fall back to address, then stable ID.
  const collator = new Intl.Collator('vi', { numeric: true });
  const byText = (a, b) => collator.compare(String(a ?? ''), String(b ?? ''));
  const nameOrder = (a, b) => byText(a.name, b.name) || byText(a.address, b.address) || byText(a.id, b.id);
  // Modes: recommended (personal picks first, otherwise catalogue order), name
  // (A–Z by display name) and distance (needs distanceFor; unknown sorts last).
  function sortPlaces(rows, mode, distanceFor) {
    const order = mode === 'name' ? nameOrder
      : mode === 'distance' && typeof distanceFor === 'function'
        ? (a, b) => distanceOrder(a, b, distanceFor) || recommendationOrder(a, b)
        : recommendationOrder;
    return [...rows].sort(order);
  }
  // Filter physical records first, then sort and group. Brand groups follow
  // their best-ranked eligible branch, or the brand name when sorting A–Z.
  function sortPlaceGroups(rows, mode, distanceFor) {
    const groups = groupPlaces(sortPlaces(rows, mode, distanceFor));
    if (mode === 'name') groups.sort((a, b) => byText(a.name, b.name) || byText(a.key, b.key));
    return groups;
  }
  const sortDishes = (rows, mode) => mode === 'name' ?
    [...rows].sort((a, b) => byText(a.name, b.name) || byText(a.id, b.id)) : [...rows];
  // Filter and sort physical records first. Never derive groups by names.
  function groupPlaces(rows) {
    const groups = new Map();
    for (const row of rows) {
      const group = row.brandGroup;
      const grouped = group && typeof group.id === 'string' && !!group.id &&
        typeof group.name === 'string' && !!group.name;
      const key = grouped ? 'brand:' + group.id : 'place:' + row.id;
      if (!groups.has(key)) groups.set(key, { key, name: grouped ? group.name : row.name, rows: [] });
      groups.get(key).rows.push(row);
    }
    return [...groups.values()];
  }
  // Splits an already sorted list of eligible physical locations into pins and
  // address-only rows for a dish-scoped map. `ordered` keeps every row in the
  // caller's sort order, so one comparison list serves both kinds; pins are
  // numbered 1..n from the mapped subset in that same order.
  // Venues that share a coordinate keep separate numbers and are never offset;
  // `sharedWith` names the others at the same point. A dish map never invents a
  // position, so a row without a valid sourced position stays address-only.
  function dishMapModel(rows, positionOf) {
    const mapped = [], unmapped = [], ordered = [], shared = new Map();
    for (const row of rows) {
      const position = positionOf(row);
      if (!position || !Array.isArray(position.latlng)) {
        unmapped.push(row); ordered.push({ row, latlng: null, number: 0, key: null, sharedWith: [] }); continue;
      }
      const key = position.latlng.join(',');
      const item = { row, latlng: position.latlng, number: mapped.length + 1, key, sharedWith: [] };
      mapped.push(item); ordered.push(item);
      shared.set(key, [...(shared.get(key) || []), row.id]);
    }
    mapped.forEach(item => { item.sharedWith = shared.get(item.key).filter(id => id !== item.row.id); });
    return { mapped, unmapped, ordered, total: rows.length };
  }
  function closestMapped(rows, distanceFor) {
    let nearest = null, distance = Infinity;
    for (const row of rows) {
      const d = distanceFor(row);
      if (Number.isFinite(d) && d < distance) { nearest = row; distance = d; }
    }
    return nearest;
  }
  function venueKindOptions(rows) {
    if (!rows.some(p => eligiblePlace(p) && p.kind === 'drinks')) return [];
    const kinds = [['food', 'Food'], ['drinks', 'Drinks'], ['experience', 'Experiences']];
    return [['', 'All places'], ...kinds.filter(([key]) => rows.some(p => eligiblePlace(p) && p.kind === key))];
  }
  function coordinates(value) {
    return !!value && typeof value.lat === 'number' && typeof value.lng === 'number'
      && Number.isFinite(value.lat) && Number.isFinite(value.lng)
      && value.lat >= 15.5 && value.lat <= 16.4 && value.lng >= 107.7 && value.lng <= 109;
  }
  function distance(a, b) {
    if (!coordinates(a) || !coordinates(b)) return null;
    const rad = x => x * Math.PI / 180;
    const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const v = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, v)));
  }
  function safeUrl(value) {
    try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : null; }
    catch { return null; }
  }
  function parseRoute(hash) {
    const parts = String(hash || '').replace(/^#/, '').split('/').filter(Boolean);
    if (['dish', 'place'].includes(parts[0])) return { view: 'discover', kind: parts[0], id: parts[1] };
    const view = parts[0] === 'places' ? 'library' : parts[0];
    const route = { view: ['discover', 'map', 'library', 'saved'].includes(view) ? view : 'discover' };
    let index = 1;
    if (route.view === 'map' && parts[index] === 'pin') { route.pin = parts[index + 1]; index += 2; }
    if (['dish', 'place'].includes(parts[index])) { route.kind = parts[index]; route.id = parts[index + 1]; }
    return route;
  }
  function routeHash(route) {
    return '#' + [route.view === 'library' ? 'places' : route.view,
      ...(route.pin ? ['pin', route.pin] : []), ...(route.kind ? [route.kind, route.id] : [])].join('/');
  }
  function priceLabel(place) {
    const p = place.priceEstimateVnd || place.priceVnd;
    if (!p || !Number.isFinite(p.min) || !Number.isFinite(p.max)) return '';
    const f = n => n >= 1000 ? (n / 1000).toLocaleString('en-US') + 'k' : String(n);
    return (place.priceEstimateVnd ? 'About ' : '') + '₫' + f(p.min) + (p.max !== p.min ? '–' + f(p.max) : '');
  }
  function savedKeys(raw) {
    try {
      const values = JSON.parse(raw || '[]');
      return Array.isArray(values) ? values.filter(v => typeof v === 'string' && /^(dish|place):[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)) : [];
    } catch { return []; }
  }
  return { normalize, matches, matchesDish, matchesPlace, eligibleDish, eligiblePlace, publicCatalogue, recommendationOrder, distanceOrder, sortPlaces, sortPlaceGroups, sortDishes, groupPlaces, dishMapModel, closestMapped, venueKindOptions, coordinates, distance, safeUrl, parseRoute, routeHash, priceLabel, savedKeys };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = GuideCore;
