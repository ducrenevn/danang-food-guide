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
  function matchesPlace(query, row, dishes, joins, areaLabel = '') {
    // A complete dish name means places where that dish is actually linked.
    // Do not accidentally assemble “bánh mì” from “bánh tráng” and “mì Quảng”.
    const phrase = value => words(value).join(' ');
    const exact = dishes.filter(d => [d.name, d.englishName, d.id].some(value => phrase(value) === phrase(query)));
    const linked = joins.filter(j => j.placeId === row.id).map(j => dishes.find(d => d.id === j.dishId)).filter(Boolean);
    if (phrase(query) && exact.length) return linked.some(d => exact.some(match => match.id === d.id));
    return matches(query, [row.name, row.description, row.address, row.orderNote, row.area, row.cuisine, row.mealTimes, areaLabel,
      row.recommendationType === 'personal' ? 'personal pick favourite' : 'researched',
      linked.map(d => [d.name, d.englishName, d.description])]);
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
  return { normalize, matches, matchesPlace, coordinates, distance, safeUrl, parseRoute, routeHash, priceLabel, savedKeys };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = GuideCore;
