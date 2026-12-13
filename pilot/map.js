'use strict';

// Restaurant positions come from the curated dataset, never neighbourhood demos.
const MAP_DEFAULT = [16.0645, 108.2295];
let liveMap = null;
let markerGroup = null;
let markerRefs = new Map();
let mapBuilt = false;
let tileFailed = false;
let mapSearchTimer = null;
let pendingMapLocation = null;
let compactLayoutFrame = null;
let compactGeometryChanged = false;
let compactResizeObserver = null;
let mapFitObserver = null, mapFitFrame = 0;

function validMapCoordinates(c) {
  return !!c && Number.isFinite(c.lat) && Number.isFinite(c.lng) &&
    c.lat >= 15.5 && c.lat <= 16.4 && c.lng >= 107.7 && c.lng <= 109;
}

function mapPosition(p) {
  if (!p || !validMapCoordinates(p.coordinates)) return null;
  // Pin provenance is distinct from listing evidence; unsourced coordinates stay off the map.
  const provenance = p.coordinateSource || p.coordinates.source || p.coordinates.sourceUrl;
  if (!provenance) return null;
  return {latlng: [p.coordinates.lat, p.coordinates.lng], approx: false};
}

function mapDishNames(p) {
  return S.joins.filter(j => j.placeId === p.id).map(j => dish(j.dishId))
    .filter(Boolean).map(d => d.name + ' ' + d.englishName).join(' ');
}

function mapList() {
  const result = S.places.filter(p => {
    if (!eligiblePlace(p) || (S.mapArea && p.area !== S.mapArea) || (S.mapKind && p.kind !== S.mapKind)) return false;
    if (S.mapDish && !S.joins.some(j => j.placeId === p.id && j.dishId === S.mapDish)) return false;
    return GuideCore.matchesPlace(S.mapQuery || '', p, S.dishes, S.joins, labels[p.area], S.guides);
  });
  // The map lists physical branches (never grouped) in the same orders as Places.
  return GuideCore.sortPlaces(result, placeSortMode(S.mapSort), hotelDistance);
}

function resetMap() {
  clearTimeout(mapSearchTimer);
  pendingMapLocation = null;
  compactResizeObserver?.disconnect();
  compactResizeObserver = null;
  mapFitObserver?.disconnect();
  mapFitObserver = null;
  cancelAnimationFrame(mapFitFrame);
  cancelHotelEdit(false);
  disposeBasemap();
  if (liveMap) {
    try { liveMap.remove(); } catch (_) { /* A failed renderer may already be gone. */ }
  }
  liveMap = null;
  hotelMarker = null;
  markerGroup = null;
  markerRefs.clear();
  mapBuilt = false;
  tileFailed = false;
  closeCompact();
  $('map').replaceChildren();
}

function showMap() {
  if (!mapBuilt) buildMap();
  if (liveMap) {
    requestAnimationFrame(() => {
      liveMap?.invalidateSize({pan: false});
      if (S.selected) keepPinVisible(S.selected);
    });
  } else initStreetMap();
}

function buildMap() {
  const root = $('map');
  root.classList.add('map-view');
  const header = el('div', 'map-heading');
  header.append(el('h1', '', 'Find your next stop.'), el('p', 'muted', 'The city centre, the river and the beach.'));
  root.replaceChildren(header);
  const hotelBox = el('section', 'hotel-controls');
  hotelBox.id = 'hotel-controls';
  hotelBox.setAttribute('aria-label', 'My hotel');
  root.append(hotelBox);
  renderHotelControls();
  const filter = el('div', 'map-filter');
  filter.id = 'map-filter';
  root.append(filter);
  const layout = el('div', 'map-layout');
  const frame = el('div', 'map-frame');
  frame.id = 'map-frame';
  const canvas = el('div', 'map-canvas');
  canvas.id = 'street-map';
  canvas.setAttribute('aria-label', 'Interactive map of curated places in Da Nang');
  const toolbar = el('div', 'map-floating-tools');
  const reset = button('Show all', 'secondary', fitPins);
  reset.setAttribute('aria-label', 'Fit all filtered places and my hotel on the map');
  toolbar.append(reset);
  const placement = el('div', 'hotel-placement');
  placement.id = 'hotel-placement';
  placement.hidden = true;
  const crosshair = el('div', 'hotel-crosshair');
  crosshair.id = 'hotel-crosshair';
  crosshair.hidden = true;
  crosshair.setAttribute('aria-hidden', 'true');
  frame.append(canvas, toolbar, crosshair, placement);
  const statusRow = el('div', 'map-tools');
  const status = el('p', 'map-status', 'Loading the map…');
  status.id = 'map-status';
  status.setAttribute('role', 'status');
  const retry = button('Retry map', 'map-retry', retryMap);
  retry.id = 'map-retry';
  retry.hidden = true;
  statusRow.append(status, retry);
  const coordinateCredit = venueCoordinateCredit();
  coordinateCredit.id = 'venue-coordinate-credit';
  frame.append(statusRow, basemapControls(), coordinateCredit);
  const list = el('details', 'map-list');
  list.open = window.innerWidth >= 950;
  const summary = el('summary', '', 'Browse places');
  summary.id = 'map-list-summary';
  const rows = el('div', 'map-rows');
  rows.id = 'map-rows';
  list.append(summary, rows);
  layout.append(frame, list);
  root.append(layout);
  mapBuilt = true;
  if (typeof ResizeObserver !== 'undefined') {
    compactResizeObserver = new ResizeObserver(() => scheduleCompactLayout(true));
    [$('compact'), canvas, document.querySelector('.bottom')].filter(Boolean).forEach(node => compactResizeObserver.observe(node));
  }
  watchMapFit();
  refreshFilter();
  refreshPlaces();
}

// Size the canvas so the map, its zoom controls and every credit beneath it sit above the
// floating navigation on the first screen. Positions are measured in document space, so the
// result does not depend on how far the page is scrolled. Short screens trade map height
// for visible attribution; the min keeps the map usable.
// map.js loads before pilot.js, which defines `$` and the application state. Listeners registered
// here can fire (for example a resize while mobile browsers settle) before that script has run.
function guideStarted() { return typeof $ === 'function' && typeof S !== 'undefined'; }
function fitMapHeight() {
  if (!guideStarted()) return;
  const canvas = $('street-map'), frame = $('map-frame'), nav = document.querySelector('.bottom');
  if (!canvas || !frame || !nav || $('map').hidden || hotelEditor || hotelPlacement) return;
  const below = frame.offsetHeight - canvas.offsetHeight;
  const summary = $('map-list-summary');
  const stacked = window.innerWidth < 950;
  const reserve = Math.max(0, window.innerHeight - nav.getBoundingClientRect().top) + 10 + below + (stacked && summary ? summary.offsetHeight + 8 : 0);
  const top = canvas.getBoundingClientRect().top + window.scrollY;
  const height = Math.round(Math.min(620, Math.max(stacked ? (window.innerHeight < 700 ? 200 : 240) : 280, window.innerHeight - top - reserve)));
  if (canvas.style.getPropertyValue('--map-fit-height') === height + 'px') return;
  // Resizing must not move the camera: keep the centre and zoom the visitor (or a test) sees.
  let camera = null;
  try { if (liveMap) camera = {center: liveMap.getCenter(), zoom: liveMap.getZoom()}; } catch { /* view not set yet */ }
  canvas.style.setProperty('--map-fit-height', height + 'px');
  liveMap?.invalidateSize({pan: false});
  if (camera) liveMap.setView(camera.center, camera.zoom, {animate: false});
}
function scheduleMapFit() {
  cancelAnimationFrame(mapFitFrame);
  mapFitFrame = requestAnimationFrame(fitMapHeight);
}
function watchMapFit() {
  if (typeof ResizeObserver === 'undefined') return;
  mapFitObserver = new ResizeObserver(scheduleMapFit);
  // Everything above and below the canvas can change its available height; the canvas itself cannot loop back.
  const frame = $('map-frame'), canvas = $('street-map');
  [...$('map').querySelectorAll('.map-heading, .hotel-controls, .map-filter'), ...[...frame.children].filter(node => node !== canvas && !node.classList.contains('map-floating-tools')), document.querySelector('.bottom')]
    .filter(Boolean).forEach(node => mapFitObserver.observe(node));
}
window.addEventListener('resize', scheduleMapFit);

async function initStreetMap() {
  const canvas = $('street-map');
  if (!canvas || liveMap || canvas.dataset.loading === 'true') return;
  canvas.dataset.loading = 'true';
  canvas.replaceChildren(el('div', 'map-loading', 'Loading the map…'));
  updateMapStatus();
  try {
    await loadLeaflet();
    if ($('street-map') !== canvas || S.view !== 'map') return;
    canvas.replaceChildren();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    liveMap = L.map(canvas, {
      zoomControl: true, attributionControl: true, scrollWheelZoom: false,
      minZoom: 10, maxZoom: 19, zoomAnimation: !reduce,
      fadeAnimation: !reduce, markerZoomAnimation: !reduce,
    }).setView(MAP_DEFAULT, 14);
    markerGroup = L.layerGroup().addTo(liveMap);
    canvas.querySelectorAll('.leaflet-control').forEach(node => compactResizeObserver?.observe(node));
    liveMap.on('click', event => {
      if (hotelPlacement) liveMap.setView(event.latlng, liveMap.getZoom(), {animate: false});
    });
    liveMap.on('moveend', updateHotelPlacement);
    liveMap.on('zoomend', updatePinScale);
    liveMap.on('resize', () => { if (S.selected) keepPinVisible(S.selected); });
    syncHotelMarker();
    refreshPlaces();
    fitPins();
    updatePinScale();
    if (pendingMapLocation && pendingMapLocation === S.selected) showPlaceLocation(pendingMapLocation);
    else if (S.selected) requestAnimationFrame(() => keepPinVisible(S.selected));
    changeBasemap(preferredBasemap());
    if (hotelEditor) renderHotelEditorStatus();
  } catch (_) {
    if ($('street-map') !== canvas) return;
    if (liveMap) { try { liveMap.remove(); } catch (_) {} }
    liveMap = null;
    markerGroup = null;
    markerRefs.clear();
    canvas.replaceChildren(el('div', 'map-unavailable', 'The map could not load. Every place is still available in the list below, with Google Maps directions.'));
    const list = $('map-rows')?.parentElement;
    if (list) list.open = true;
    refreshPlaces();
  } finally {
    canvas.dataset.loading = 'false';
    if ($('street-map') === canvas) updateMapStatus();
  }
}

// Pins shrink when the whole city is in view so neighbouring branches overlap less.
function updatePinScale() {
  const canvas = $('street-map');
  if (canvas && liveMap) canvas.classList.toggle('pins-compact', liveMap.getZoom() <= 14);
}

function retryMap() {
  if (liveMap) { tileFailed = false; changeBasemap(preferredBasemap()); }
  else initStreetMap();
}

function changeMapFilter(field, value, rebuild = false) {
  S[field] = value;
  if (currentRoute?.pin && !mapList().some(p => p.id === currentRoute.pin)) navigate({view: 'map'}, true, {restoreFocus: false});
  if (rebuild) refreshFilter();
  refreshPlaces();
  fitPins();
}

function mapSelect(labelText, options, value, onChange) {
  const label = el('label', 'map-select-label', labelText);
  const select = el('select');
  select.id = 'map-filter-' + norm(labelText).replace(/[^a-z0-9]+/g, '-');
  select.name = select.id;
  options.forEach(([value, text]) => select.add(new Option(text, value)));
  select.value = value || '';
  select.addEventListener('change', () => onChange(select.value));
  label.append(select);
  return label;
}

function refreshFilter() {
  const root = $('map-filter');
  if (!root) return;
  const input = el('input', 'map-search');
  input.id = 'map-search';
  input.name = 'map-search';
  input.type = 'search';
  input.placeholder = 'Find a place or dish';
  input.setAttribute('aria-label', 'Search map places');
  input.value = S.mapQuery || '';
  input.addEventListener('input', () => {
    S.mapQuery = input.value;
    if (currentRoute?.pin && !mapList().some(p => p.id === currentRoute.pin)) navigate({view: 'map'}, true, {restoreFocus: false});
    refreshPlaces();
    clearTimeout(mapSearchTimer);
    mapSearchTimer = setTimeout(fitPins, 220);
  });
  const advanced = el('details', 'map-more-filters');
  advanced.open = !!S.mapFiltersOpen;
  advanced.append(el('summary', '', 'Food & sort'));
  const controls = el('div', 'map-extra-controls');
  const ids = new Set(S.joins.filter(j => eligiblePlace(place(j.placeId) || {})).map(j => j.dishId));
  const foodOptions = S.dishes.filter(d => ids.has(d.id)).map(d => [d.id, d.name]);
  controls.append(mapSelect('Food', [['', 'Any food'], ...foodOptions], S.mapDish, value => changeMapFilter('mapDish', value)));
  controls.append(mapSelect('Sort places', placeSortOptions(), placeSortMode(S.mapSort), value => changeMapFilter('mapSort', value)));
  const kinds = GuideCore.venueKindOptions(S.places);
  if (kinds.length) controls.append(mapSelect('Venue type', kinds, S.mapKind, value => changeMapFilter('mapKind', value)));
  advanced.append(controls);
  advanced.addEventListener('toggle', () => { S.mapFiltersOpen = advanced.open; });
  const top = el('div', 'map-filter-top');
  top.append(input, advanced);
  const areas = new Set(S.places.filter(eligiblePlace).map(p => p.area));
  const areaChoices = [['', 'All areas'], ...Object.entries(labels).filter(([key]) => areas.has(key))];
  const areaChips = chips(areaChoices, S.mapArea || '', value => {
    changeMapFilter('mapArea', value, true);
    // This intentional selection replaces the chip row; restore its keyboard
    // position without touching the search field during ordinary typing.
    $('map-filter')?.querySelector('.map-area-chips [aria-pressed="true"]')?.focus({preventScroll: true});
  });
  areaChips.classList.add('map-area-chips');
  areaChips.setAttribute('aria-label', 'Filter map by area');
  root.replaceChildren(top, areaChips);
  if (S.mapQuery || S.mapArea || S.mapDish || S.mapKind || (S.mapSort && S.mapSort !== 'recommended')) {
    root.append(button('Clear filters', 'map-clear', () => {
      S.mapQuery = ''; S.mapArea = ''; S.mapDish = ''; S.mapKind = ''; S.mapSort = 'recommended';
      refreshFilter(); refreshPlaces(); fitPins();
    }));
  }
}

function updateMapStatus() {
  const status = $('map-status');
  if (!status) return;
  const rows = mapList();
  const n = rows.filter(mapPosition).length;
  const loading = $('street-map')?.dataset.loading === 'true' && !liveMap;
  status.textContent = loading ? 'Loading the map…' : !liveMap ? rows.length + ' places · use the list for directions' :
    tileFailed ? 'Map tiles unavailable · the place list and directions still work' :
    n + ' mapped places' + (rows.length > n ? ' · ' + (rows.length - n) + ' more in the list' : '');
  const retry = $('map-retry');
  if (retry) retry.hidden = loading || (!!liveMap && !tileFailed);
  renderBasemapStatus();
}

function isCafe(p) {
  return p.kind !== 'drinks' && (/ca phe|coffee|cafe/.test(norm(p.name)) || S.joins.some(j => j.placeId === p.id && dish(j.dishId)?.type === 'drink'));
}

function mapPlaceRow(p, pinNumber) {
  const row = el('article', 'map-place-row');
  row.dataset.place = p.id;
  const select = button('', 'map-place-open', () => selectPin(p.id, select));
  const number = pinNumber
    ? el('span', 'map-row-number' + (isCafe(p) ? ' cafe-number' : '') + (p.kind === 'drinks' ? ' drinks-number' : ''), String(pinNumber))
    : el('span', 'map-row-unpinned');
  if (!pinNumber) number.append(icon('info'));
  number.setAttribute('aria-hidden', 'true');
  const copy = el('span', 'map-row-copy');
  copy.append(el('strong', '', p.name));
  const order = S.joins.filter(j => j.placeId === p.id).map(j => dish(j.dishId)?.name).filter(Boolean);
  if (order.length) copy.append(el('span', 'map-row-food', order.slice(0, 3).join(' · ')));
  else if (p.kind === 'drinks') copy.append(el('span', 'map-row-food', 'Drinks'));
  copy.append(el('span', 'map-row-area', labels[p.area] || p.area));
  if (p.brandGroup) copy.append(el('span', 'map-row-note', p.address));
  const distance = hotelDistanceLabel(p);
  if (distance) copy.append(el('span', 'hotel-distance', distance));
  if (!pinNumber) copy.append(el('span', 'map-row-note', 'Address only · map pin not confirmed'));
  select.append(number, copy);
  select.setAttribute('aria-label', 'View ' + placeAccessibleName(p));
  const actions = el('div', 'map-row-actions');
  const badge = el('span', 'map-row-source', p.recommendationType === 'personal' ? 'Personal pick' : 'Researched suggestion');
  const go = link('Directions', directions(p), 'map-directions');
  go.setAttribute('aria-label', 'Directions to ' + placeAccessibleName(p));
  actions.append(badge, go);
  row.append(select, actions);
  return row;
}

function refreshPlaces() {
  const rows = $('map-rows');
  if (!rows) return;
  const focusPin = document.activeElement?.dataset?.pin;
  rows.replaceChildren();
  markerGroup?.clearLayers();
  markerRefs.clear();
  const items = mapList();
  let pinNumber = 0;
  items.forEach(p => {
    const position = mapPosition(p);
    const number = position ? ++pinNumber : null;
    rows.append(mapPlaceRow(p, number));
    if (!position || !markerGroup) return;
    const icon = L.divIcon({
      className: 'guide-marker' + (isCafe(p) ? ' cafe-marker' : '') + (p.kind === 'drinks' ? ' drinks-marker' : ''),
      html: '<span class="marker-head">' + number + '</span><span class="marker-tail"></span>',
      iconSize: [44, 49], iconAnchor: [22, 46],
    });
    const marker = L.marker(position.latlng, {icon, keyboard: true, title: placeAccessibleName(p), riseOnHover: true}).addTo(markerGroup);
    markerRefs.set(p.id, marker);
    marker.bindTooltip(el('span', '', placeAccessibleName(p)), {direction: 'top', offset: [0, -38]});
    const node = marker.getElement();
    if (node) {
      node.dataset.pin = p.id;
      node.setAttribute('role', 'button');
      node.setAttribute('aria-label', 'View ' + placeAccessibleName(p));
      node.setAttribute('aria-pressed', String(S.selected === p.id));
      // Leaflet binds Enter to its own popups, not to a custom preview sheet.
      // Handle both button keys here so each key press selects the place once.
      node.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault(); event.stopPropagation();
          if (!event.repeat && !hotelPlacement) selectPin(p.id, node);
        }
      });
      if (p.id === focusPin) node.focus({preventScroll: true});
    }
    marker.on('click', () => { if (!hotelPlacement) selectPin(p.id, marker.getElement()); });
  });
  if (!items.length) {
    const message = el('div', 'map-empty');
    message.append(el('p', '', 'No places match these filters.'), button('Show every place', 'secondary', () => {
      S.mapQuery = ''; S.mapArea = ''; S.mapDish = ''; S.mapKind = ''; S.mapSort = 'recommended';
      refreshFilter(); refreshPlaces(); fitPins();
    }));
    rows.append(message);
  }
  $('map-list-summary').textContent = 'Browse ' + items.length + (items.length === 1 ? ' place' : ' places');
  updateMapStatus();
  highlight();
  if (S.selected) revealPlaceRow(S.selected);
}

function fitPins() {
  if (!liveMap || hotelPlacement) return;
  const points = mapList().map(mapPosition).filter(Boolean).map(p => p.latlng);
  if (hotel) points.push([hotel.lat, hotel.lng]);
  liveMap.invalidateSize({pan: false});
  if (points.length) liveMap.fitBounds(L.latLngBounds(points), {padding: [42, 48], maxZoom: 16, animate: false});
  else liveMap.setView(MAP_DEFAULT, 14, {animate: false});
  if (S.selected) requestAnimationFrame(() => keepPinVisible(S.selected));
}

function highlight() {
  markerRefs.forEach((marker, id) => {
    const node = marker.getElement();
    if (!node) return;
    const selected = id === S.selected;
    node.classList.toggle('selected', selected);
    node.setAttribute('aria-pressed', String(selected));
    marker.setZIndexOffset(selected ? 600 : 0);
  });
  document.querySelectorAll('#map-rows [data-place]').forEach(row => {
    row.classList.toggle('selected', row.dataset.place === S.selected);
    row.querySelector('button')?.setAttribute('aria-pressed', String(row.dataset.place === S.selected));
  });
}

function selectPin(id, focus) {
  if (pendingPop || hotelPlacement) return;
  const selected = place(id);
  if (!selected || !eligiblePlace(selected)) return;
  const already = !!currentRoute?.pin;
  navigate({view: 'map', pin: id}, already);
  if (focus?.isConnected) S.returnFocus = focus;
}

function renderPin(id, focus) {
  const p = place(id);
  if (!p) return;
  // A Back/deep-link transition to a restaurant ends hotel placement first,
  // so its preview cannot sit over the active crosshair or capture its taps.
  if (hotelPlacement) cancelHotelEdit(false);
  if (pendingMapLocation && pendingMapLocation !== id) pendingMapLocation = null;
  S.selected = id;
  if (focus?.isConnected) S.returnFocus = focus;
  highlight();
  const root = $('compact');
  root.replaceChildren();
  root.setAttribute('aria-label', placeAccessibleName(p) + ' preview');
  const head = el('div', 'compact-head');
  // Restaurant previews are text-only; do not borrow representative dish imagery.
  const text = button('', 'compact-text', () => openDetail('place', id, true));
  text.append(el('p', 'compact-kicker', p.recommendationType === 'personal' ? 'Personal pick' : 'Researched suggestion'), el('h3', '', p.name));
  const order = S.joins.filter(j => j.placeId === id).map(j => dish(j.dishId)?.name).filter(Boolean);
  text.append(el('p', 'muted', order.length ? order.slice(0, 3).join(' · ') : p.kind === 'drinks' ? 'Drinks · ' + (labels[p.area] || p.area) : labels[p.area] || p.area));
  const close = button('×', 'icon-button', closePreview);
  close.setAttribute('aria-label', 'Close place preview');
  head.append(text, close);
  const note = hotelDistanceLabel(p) || (labels[p.area] || p.area);
  root.append(head, el('p', 'preview-caption', note));
  if (p.brandGroup) root.append(el('p', 'preview-caption', p.address));
  if (!mapPosition(p)) root.append(el('p', 'preview-caption', 'Pin not confirmed. Directions use the place name and address.'));
  const position = mapPosition(p);
  const sameLocation = position ? mapList().filter(other => {
    const otherPosition = mapPosition(other);
    return other.id !== p.id && otherPosition && otherPosition.latlng[0] === position.latlng[0] && otherPosition.latlng[1] === position.latlng[1];
  }) : [];
  if (sameLocation.length) {
    const choices = el('div', 'same-location-choices');
    choices.append(el('p', 'muted', 'Also at this location'));
    sameLocation.forEach(other => choices.append(button(other.name, 'secondary', () => {
      selectPin(other.id, markerRefs.get(other.id)?.getElement());
      $('compact')?.querySelector('.compact-text')?.focus({preventScroll: true});
    })));
    root.append(choices);
  }
  const actions = el('div', 'actions');
  actions.append(link('Directions', directions(p), 'primary'), button('Details', 'secondary', () => openDetail('place', id, true)));
  root.append(actions);
  root.hidden = false;
  document.body.classList.add('map-place-selected');
  updateCompactLayout();
  revealPlaceRow(id);
  requestAnimationFrame(() => keepPinVisible(id));
}

function closeCompact(restore = false) {
  $('compact').hidden = true;
  document.body.classList.remove('map-place-selected');
  const id = S.selected;
  S.selected = null;
  updateCompactLayout();
  highlight();
  if (restore) focusByPlace(id);
}

function revealPlaceRow(id) {
  const rows = $('map-rows'), list = rows?.parentElement;
  const row = rows?.querySelector('[data-place="' + id + '"]');
  if (!row || !list?.open || window.innerWidth < 950) return false;
  const frame = list.getBoundingClientRect(), item = row.getBoundingClientRect();
  const nav = document.querySelector('.bottom')?.getBoundingClientRect();
  const navOverlaps = nav && nav.left < frame.right && nav.right > frame.left;
  const top = Math.max(0, frame.top + ($('map-list-summary')?.getBoundingClientRect().height || 0)) + 8;
  const bottom = Math.min(frame.bottom, window.innerHeight, navOverlaps ? nav.top : Infinity) - 8;
  if (item.top < top) list.scrollTop += item.top - top;
  else if (item.bottom > bottom) list.scrollTop += item.bottom - bottom;
  return true;
}

function focusByPlace(id) {
  if (!id || S.view !== 'map') return false;
  const pin = markerRefs.get(id)?.getElement();
  if (pin?.isConnected) {
    const rect = pin.getBoundingClientRect(), canvas = $('street-map')?.getBoundingClientRect();
    const nav = document.querySelector('.bottom')?.getBoundingClientRect();
    const blockers = [...$('street-map').querySelectorAll('.leaflet-control,.maplibregl-ctrl-attrib'),
      $('map-frame')?.querySelector('.map-floating-tools'), $('map-filter')?.querySelector('.map-extra-controls'),
      !$('compact').hidden ? $('compact') : null].filter(Boolean).map(node => node.getBoundingClientRect());
    const covered = blockers.some(box => box.width && box.height && rect.left < box.right && rect.right > box.left && rect.top < box.bottom && rect.bottom > box.top);
    if (!covered && canvas && rect.width && rect.height && rect.top >= Math.max(canvas.top, 0) && rect.bottom <= Math.min(canvas.bottom, window.innerHeight, nav ? nav.top : Infinity) && rect.left >= canvas.left && rect.right <= canvas.right) {
      pin.focus({preventScroll: true}); return true;
    }
  }
  const row = $('map-rows')?.querySelector('[data-place="' + id + '"]');
  const control = row?.querySelector('button');
  if (!control) return false;
  const list = $('map-rows').parentElement;
  list.open = true;
  if (window.innerWidth >= 950) revealPlaceRow(id);
  const rect = row.getBoundingClientRect(), nav = document.querySelector('.bottom')?.getBoundingClientRect();
  if (rect.top < 8 || rect.bottom > (nav ? nav.top : window.innerHeight) - 8) row.scrollIntoView({block: 'center', behavior: 'instant'});
  control.focus({preventScroll: true}); return true;
}

function showPlaceLocation(id) {
  const position = mapPosition(place(id));
  if (!position || S.selected !== id) return false;
  if (!liveMap) { pendingMapLocation = id; return false; }
  pendingMapLocation = null;
  if (liveMap.getZoom() < 16) liveMap.setView(position.latlng, 16, {animate: false});
  keepPinVisible(id);
  return true;
}

function scheduleCompactLayout(ensurePin = false) {
  if (ensurePin === true) compactGeometryChanged = true;
  if (compactLayoutFrame !== null) return;
  compactLayoutFrame = requestAnimationFrame(() => {
    compactLayoutFrame = null;
    const ensureVisible = compactGeometryChanged;
    compactGeometryChanged = false;
    updateCompactLayout();
    if (ensureVisible && typeof S !== 'undefined' && S.selected) keepPinVisible(S.selected);
  });
}

function updateCompactLayout() {
  if (!guideStarted()) return;
  const sheet = $('compact'), canvas = $('street-map');
  if (!sheet || sheet.hidden || typeof S === 'undefined' || S.view !== 'map' || !canvas) {
    document.documentElement.style.removeProperty('--map-preview-clearance');
    return;
  }
  const nav = document.querySelector('.bottom')?.getBoundingClientRect();
  if (window.innerWidth >= 950) {
    const frame = canvas.getBoundingClientRect();
    const attributionHeight = Math.max(0, ...[...canvas.querySelectorAll('.leaflet-control-attribution,.maplibregl-ctrl-attrib')].map(node => node.getBoundingClientRect().height));
    const reserve = attributionHeight + 14;
    sheet.style.bottom = 'auto';
    sheet.style.left = frame.left + 12 + 'px';
    sheet.style.width = Math.min(410, frame.width - 24) + 'px';
    sheet.style.maxHeight = Math.max(120, frame.height - reserve - 24) + 'px';
    const bottom = Math.min(frame.bottom - reserve, nav ? nav.top - 12 : window.innerHeight - 12);
    sheet.style.top = Math.max(frame.top + 12, bottom - sheet.getBoundingClientRect().height) + 'px';
    document.documentElement.style.removeProperty('--map-preview-clearance');
  } else {
    ['top', 'left', 'width', 'max-height'].forEach(key => sheet.style.removeProperty(key));
    sheet.style.bottom = Math.max(0, nav ? window.innerHeight - nav.top : 68) + 'px';
    const clearance = Math.ceil(window.innerHeight - sheet.getBoundingClientRect().top);
    document.documentElement.style.setProperty('--map-preview-clearance', Math.max(0, clearance) + 'px');
  }
}

// Find the nearest legal marker anchor, preserving it exactly when already
// visible. Obstacle rectangles are expanded by the marker size and padding.
function pinVisibilityTarget(point, bounds, obstacles) {
  if (bounds.left > bounds.right || bounds.top > bounds.bottom) return null;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const xs = [clamp(point.x, bounds.left, bounds.right), bounds.left, bounds.right];
  const ys = [clamp(point.y, bounds.top, bounds.bottom), bounds.top, bounds.bottom];
  obstacles.forEach(rect => {
    xs.push(clamp(rect.left - .5, bounds.left, bounds.right), clamp(rect.right + .5, bounds.left, bounds.right));
    ys.push(clamp(rect.top - .5, bounds.top, bounds.bottom), clamp(rect.bottom + .5, bounds.top, bounds.bottom));
  });
  let target = null, best = Infinity;
  xs.forEach(x => ys.forEach(y => {
    if (obstacles.some(rect => x > rect.left && x < rect.right && y > rect.top && y < rect.bottom)) return;
    const distance = (point.x - x) ** 2 + (point.y - y) ** 2;
    if (distance < best) { target = {x, y}; best = distance; }
  }));
  return target;
}

function keepPinVisible(id, allowScroll = true) {
  if (!liveMap || S.selected !== id || hotelPlacement) return;
  const position = mapPosition(place(id));
  if (!position) return;
  const canvas = $('street-map');
  updateCompactLayout();
  const sheet = $('compact');
  const frame = canvas.getBoundingClientRect();
  const nav = document.querySelector('.bottom')?.getBoundingClientRect();
  const gap = 12;
  const bounds = {
    left: Math.max(frame.left, 0) + 22 + gap,
    right: Math.min(frame.right, window.innerWidth) - 22 - gap,
    top: Math.max(frame.top, 0) + 46 + gap,
    bottom: Math.min(frame.bottom, window.innerHeight, nav ? nav.top : Infinity) - 3 - gap,
  };
  const controls = [...canvas.querySelectorAll('.leaflet-control,.maplibregl-ctrl-attrib'),
    $('map-frame')?.querySelector('.map-floating-tools'),
    $('map-filter')?.querySelector('.map-extra-controls'), !sheet.hidden ? sheet : null].filter(Boolean);
  const obstacles = controls.map(node => node.getBoundingClientRect()).filter(rect => rect.width && rect.height)
    .map(rect => ({left: rect.left - 22 - gap, right: rect.right + 22 + gap, top: rect.top - 3 - gap, bottom: rect.bottom + 46 + gap}));
  const point = liveMap.latLngToContainerPoint(position.latlng);
  const anchor = {x: point.x + frame.left, y: point.y + frame.top};
  const target = pinVisibilityTarget(anchor, bounds, obstacles);
  if (!target && allowScroll) {
    canvas.scrollIntoView({block: 'start', behavior: 'instant'});
    requestAnimationFrame(() => keepPinVisible(id, false));
    return;
  }
  if (!target) return;
  const dx = anchor.x - target.x, dy = anchor.y - target.y;
  if (Math.abs(dx) > .5 || Math.abs(dy) > .5) liveMap.panBy([dx, dy], {animate: false});
}

window.addEventListener('scroll', scheduleCompactLayout, {passive: true});
window.addEventListener('resize', () => scheduleCompactLayout(true));
