'use strict';

// Restaurant positions come from the curated dataset, never neighbourhood demos.
const MAP_DEFAULT = [16.0645, 108.2295];
let liveMap = null;
let markerGroup = null;
let markerRefs = new Map();
let mapBuilt = false;
let tileFailed = false;
let mapSearchTimer = null;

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
    if (!eligiblePlace(p) || (S.mapArea && p.area !== S.mapArea)) return false;
    if (S.mapDish && !S.joins.some(j => j.placeId === p.id && j.dishId === S.mapDish)) return false;
    return GuideCore.matchesPlace(S.mapQuery || '', p, S.dishes, S.joins, labels[p.area]);
  });
  if (S.mapSort === 'hotel' && hotel) {
    result.sort((a, b) => (hotelDistance(a) ?? Infinity) - (hotelDistance(b) ?? Infinity) || a.name.localeCompare(b.name));
  } else if (S.mapSort === 'name') {
    result.sort((a, b) => a.name.localeCompare(b.name));
  }
  return result;
}

function resetMap() {
  clearTimeout(mapSearchTimer);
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
  frame.append(statusRow, basemapControls());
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
  refreshFilter();
  refreshPlaces();
}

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
    liveMap.on('click', event => {
      if (hotelPlacement) liveMap.setView(event.latlng, liveMap.getZoom(), {animate: false});
    });
    liveMap.on('moveend', updateHotelPlacement);
    liveMap.on('resize', () => { if (S.selected) keepPinVisible(S.selected); });
    syncHotelMarker();
    refreshPlaces();
    fitPins();
    if (S.selected) requestAnimationFrame(() => keepPinVisible(S.selected));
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

function retryMap() {
  if (liveMap) { tileFailed = false; changeBasemap(preferredBasemap()); }
  else initStreetMap();
}

function changeMapFilter(field, value, rebuild = false) {
  S[field] = value;
  if (currentRoute?.pin && !mapList().some(p => p.id === currentRoute.pin)) navigate({view: 'map'}, true, 0);
  if (rebuild) refreshFilter();
  refreshPlaces();
  fitPins();
}

function mapSelect(labelText, options, value, onChange) {
  const label = el('label', 'map-select-label', labelText);
  const select = el('select');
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
  input.type = 'search';
  input.placeholder = 'Find a place or dish';
  input.setAttribute('aria-label', 'Search map places');
  input.value = S.mapQuery || '';
  input.addEventListener('input', () => {
    S.mapQuery = input.value;
    if (currentRoute?.pin && !mapList().some(p => p.id === currentRoute.pin)) navigate({view: 'map'}, true, 0);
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
  const sortOptions = [['recommended', 'Guide order'], ['name', 'A–Z']];
  if (hotel) sortOptions.splice(1, 0, ['hotel', 'Near my hotel']);
  controls.append(mapSelect('Sort places', sortOptions, hotel ? (S.mapSort || 'recommended') : (S.mapSort === 'hotel' ? 'recommended' : S.mapSort || 'recommended'), value => changeMapFilter('mapSort', value)));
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
  if (S.mapQuery || S.mapArea || S.mapDish || (S.mapSort && S.mapSort !== 'recommended')) {
    root.append(button('Clear filters', 'map-clear', () => {
      S.mapQuery = ''; S.mapArea = ''; S.mapDish = ''; S.mapSort = 'recommended';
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
  return /ca phe|coffee|cafe/.test(norm(p.name)) || S.joins.some(j => j.placeId === p.id && dish(j.dishId)?.type === 'drink');
}

function mapPlaceRow(p, index) {
  const row = el('article', 'map-place-row');
  row.dataset.place = p.id;
  const select = button('', 'map-place-open', () => selectPin(p.id, select));
  const number = el('span', 'map-row-number' + (isCafe(p) ? ' cafe-number' : ''), String(index + 1));
  number.setAttribute('aria-hidden', 'true');
  const copy = el('span', 'map-row-copy');
  copy.append(el('strong', '', p.name));
  const order = S.joins.filter(j => j.placeId === p.id).map(j => dish(j.dishId)?.name).filter(Boolean);
  if (order.length) copy.append(el('span', 'map-row-food', order.slice(0, 3).join(' · ')));
  copy.append(el('span', 'map-row-area', labels[p.area] || p.area));
  const distance = hotelDistanceLabel(p);
  if (distance) copy.append(el('span', 'hotel-distance', distance));
  if (!mapPosition(p)) copy.append(el('span', 'map-row-note', 'Address available · map pin not confirmed'));
  select.append(number, copy);
  select.setAttribute('aria-label', 'View ' + p.name);
  const actions = el('div', 'map-row-actions');
  const badge = el('span', 'map-row-source', p.recommendationType === 'personal' ? 'Personal pick' : 'Researched');
  const go = link('Directions', directions(p), 'map-directions');
  go.setAttribute('aria-label', 'Directions to ' + p.name);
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
  items.forEach((p, i) => {
    rows.append(mapPlaceRow(p, i));
    const position = mapPosition(p);
    if (!position || !markerGroup) return;
    const icon = L.divIcon({
      className: 'guide-marker' + (isCafe(p) ? ' cafe-marker' : ''),
      html: '<span class="marker-head">' + (i + 1) + '</span><span class="marker-tail"></span>',
      iconSize: [44, 49], iconAnchor: [22, 46],
    });
    const marker = L.marker(position.latlng, {icon, keyboard: true, title: p.name, riseOnHover: true}).addTo(markerGroup);
    markerRefs.set(p.id, marker);
    marker.bindTooltip(el('span', '', p.name), {direction: 'top', offset: [0, -38]});
    const node = marker.getElement();
    if (node) {
      node.dataset.pin = p.id;
      node.setAttribute('role', 'button');
      node.setAttribute('aria-label', 'View ' + p.name);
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
      S.mapQuery = ''; S.mapArea = ''; S.mapDish = ''; S.mapSort = 'recommended';
      refreshFilter(); refreshPlaces(); fitPins();
    }));
    rows.append(message);
  }
  $('map-list-summary').textContent = 'Browse ' + items.length + (items.length === 1 ? ' place' : ' places');
  updateMapStatus();
  highlight();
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
  navigate({view: 'map', pin: id}, already, already ? (history.state?.depth || 0) : 1);
  if (focus?.isConnected) S.returnFocus = focus;
}

function renderPin(id, focus) {
  const p = place(id);
  if (!p) return;
  // A Back/deep-link transition to a restaurant ends hotel placement first,
  // so its preview cannot sit over the active crosshair or capture its taps.
  if (hotelPlacement) cancelHotelEdit(false);
  S.selected = id;
  if (focus?.isConnected) S.returnFocus = focus;
  highlight();
  const root = $('compact');
  root.replaceChildren();
  root.setAttribute('aria-label', p.name + ' preview');
  const head = el('div', 'compact-head');
  const d = dish(S.joins.find(j => j.placeId === id)?.dishId);
  if (d) {
    const thumb = photo(d);
    thumb.classList.add('compact-thumb');
    thumb.setAttribute('aria-label', 'Representative dish image');
    thumb.append(el('span', 'dish-photo-tag', 'Dish image'));
    head.append(thumb);
  }
  const text = button('', 'compact-text', () => openDetail('place', id, true));
  text.append(el('p', 'compact-kicker', p.recommendationType === 'personal' ? 'Personal pick' : 'Researched place'), el('h3', '', p.name));
  const order = S.joins.filter(j => j.placeId === id).map(j => dish(j.dishId)?.name).filter(Boolean);
  text.append(el('p', 'muted', order.length ? order.slice(0, 3).join(' · ') : labels[p.area] || p.area));
  const close = button('×', 'icon-button', closePreview);
  close.setAttribute('aria-label', 'Close place preview');
  head.append(text, close);
  const note = hotelDistanceLabel(p) || (labels[p.area] || p.area);
  root.append(head, el('p', 'preview-caption', note));
  if (!mapPosition(p)) root.append(el('p', 'preview-caption', 'Pin not confirmed. Directions use the restaurant name and address.'));
  const actions = el('div', 'actions');
  actions.append(link('Directions', directions(p), 'primary'), button('Details', 'secondary', () => openDetail('place', id, true)));
  root.append(actions);
  root.hidden = false;
  document.body.classList.add('map-place-selected');
  requestAnimationFrame(() => keepPinVisible(id));
}

function closeCompact(restore = false) {
  $('compact').hidden = true;
  document.body.classList.remove('map-place-selected');
  const id = S.selected;
  S.selected = null;
  highlight();
  if (restore) {
    const focus = S.returnFocus?.isConnected ? S.returnFocus : markerRefs.get(id)?.getElement();
    focus?.focus({preventScroll: true});
  }
}

function keepPinVisible(id) {
  if (!liveMap || S.selected !== id || hotelPlacement) return;
  const position = mapPosition(place(id));
  if (!position) return;
  const canvas = $('street-map');
  const sheet = $('compact');
  const frame = canvas.getBoundingClientRect();
  const panel = !sheet.hidden ? sheet.getBoundingClientRect() : null;
  const nav = document.querySelector('.bottom')?.getBoundingClientRect();
  let top = Math.max(frame.top + 62, 12);
  let bottom = Math.min(frame.bottom - 26, window.innerHeight - 18, nav ? nav.top - 14 : Infinity);
  const point = liveMap.latLngToContainerPoint(position.latlng);
  const x = point.x + frame.left;
  const y = point.y + frame.top;
  if (panel && x > panel.left - 24 && x < panel.right + 24 && panel.top < bottom && panel.bottom > top) bottom = panel.top - 22;
  if (bottom - top < 70) {
    canvas.scrollIntoView({block: 'start', behavior: 'instant'});
    requestAnimationFrame(() => {
      if (!liveMap || S.selected !== id || sheet.hidden) return;
      const r = canvas.getBoundingClientRect();
      const h = Math.max(90, Math.min(r.height - 90, sheet.getBoundingClientRect().top - r.top - 45));
      const p = liveMap.latLngToContainerPoint(position.latlng);
      liveMap.panBy([p.x - r.width / 2, p.y - h / 2 - 40], {animate: false});
    });
    return;
  }
  const left = Math.max(frame.left + 30, 16);
  const right = Math.min(frame.right - 30, window.innerWidth - 16);
  const dx = x < left ? x - left : x > right ? x - right : 0;
  const dy = y < top ? y - top : y > bottom ? y - bottom : 0;
  if (dx || dy) liveMap.panBy([dx, dy], {animate: false});
}
