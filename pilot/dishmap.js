'use strict';

// A map of one dish's eligible places, embedded in its "Where to eat" tab.
//
// basemap.js keeps singleton renderer state for the main Map view (liveMap,
// basemapLayer, mapGeneration and friends). This controller never touches it:
// each view owns its Leaflet map, layers, observer, timers, fetch and request
// generation, and tears all of them down when it is hidden, closed or replaced.
// Only side-effect-free helpers are shared: the library loaders, the calm
// Liberty style transform, attribution text and the venue coordinate credit.

let dishMapActive = null;

// One embedded map exists at a time (the detail dialog is a single instance).
function disposeDishMap() {
  const active = dishMapActive;
  dishMapActive = null;
  active?.destroy();
}

function dishMapRemoveLayer(map, layer) {
  if (!layer || !map) return;
  try { if (map.hasLayer(layer)) map.removeLayer(layer); }
  catch (error) {
    // A half-initialised vector bridge may throw in onRemove; never let that block cleanup.
    try { layer.getContainer?.()?.remove(); layer._container?.remove(); } catch (_) { /* already gone */ }
    console.warn('Dish map layer cleanup failed', error);
  }
}

// Two active vector renderers are avoided: while the main Map view is behind the
// dialog and holds a vector layer, the embedded map uses OpenStreetMap raster tiles.
function dishMapVectorAllowed() {
  return !(S.view === 'map' && basemapLayer);
}

function dishMapMarkerIcon(item) {
  const row = item.row;
  return L.divIcon({
    className: 'guide-marker' + (isCafe(row) ? ' cafe-marker' : '') + (row.kind === 'drinks' ? ' drinks-marker' : ''),
    html: '<span class="marker-head">' + item.number + '</span><span class="marker-tail"></span>',
    iconSize: [44, 49], iconAnchor: [22, 46],
  });
}

function validDishMapView(view) {
  return Array.isArray(view) && view.length === 3 && view.every(Number.isFinite) &&
    validMapCoordinates({ lat: view[0], lng: view[1] }) && view[2] >= 10 && view[2] <= 19;
}

// config: { dish, joins: Map(placeId -> association), rows(): sorted eligible places,
//   selected, view, remember(patch), open(placeId) }
function createDishMapView(config) {
  disposeDishMap();
  const inst = {
    destroyed: false, token: 0, mounting: false, map: null, layer: null, raster: null, vector: null,
    hotelMarker: null, markers: new Map(), glTimer: null, fetchAbort: null, rememberTimer: null,
    tileFailed: false, failed: false, note: '', moving: false,
    selected: config.selected || null, view: validDishMapView(config.view) ? config.view : null,
    origin: null, // the row a keyboard selection came from, so focus can return to it
  };
  let model = GuideCore.dishMapModel(config.rows(), mapPosition);
  let byId = new Map();

  const root = el('div', 'dish-map-view');
  const count = el('p', 'selection-note dish-map-count');
  const frame = el('div', 'dish-map-frame');
  const canvas = el('div', 'dish-map-canvas');
  canvas.setAttribute('role', 'group');
  const move = button('Move map', 'secondary dish-map-move', () => setMoving(!inst.moving));
  move.hidden = true;
  frame.append(canvas, move);
  const tools = el('div', 'map-tools dish-map-tools');
  const status = el('p', 'map-status dish-map-status'); status.setAttribute('role', 'status');
  const retry = button('Retry map', 'map-retry', () => { teardown(); mount(); });
  retry.hidden = true;
  tools.append(status, retry);
  const selectedBox = el('section', 'dish-map-selected');
  selectedBox.setAttribute('aria-label', 'Selected place');
  const live = el('p', 'visually-hidden'); live.setAttribute('role', 'status');
  const rowsTitle = el('h4', 'dish-map-rows-title');
  const rows = el('div', 'map-rows dish-map-rows');
  // Map, status and credit stay together; the summary sits beside them on wide screens.
  const mapColumn = el('div', 'dish-map-main'), top = el('div', 'dish-map-top');
  mapColumn.append(frame, tools, venueCoordinateCredit());
  top.append(mapColumn, selectedBox);
  root.append(count, top, live, rowsTitle, rows);

  const currentView = () => {
    if (!inst.map) return inst.view;
    const centre = inst.map.getCenter();
    return [Number(centre.lat.toFixed(5)), Number(centre.lng.toFixed(5)), inst.map.getZoom()];
  };
  const persist = () => {
    clearTimeout(inst.rememberTimer); inst.rememberTimer = null;
    config.remember({ dishMapSelected: inst.selected || null, dishMapView: currentView() });
  };
  const alive = token => !inst.destroyed && token === inst.token;

  function updateStatus() {
    const loading = inst.mounting && !inst.map;
    status.textContent = loading ? 'Loading the map…' : !inst.map ? '' :
      inst.tileFailed ? 'Map tiles unavailable · the place list and directions still work' : inst.note;
    retry.hidden = loading || !(inst.map ? inst.tileFailed : inst.failed);
  }

  function setMoving(on) {
    inst.moving = on;
    if (inst.map) {
      inst.map.dragging[on ? 'enable' : 'disable']();
      inst.map.touchZoom[on ? 'enable' : 'disable']();
    }
    canvas.classList.toggle('is-moving', on);
    move.textContent = on ? 'Done' : 'Move map';
    move.setAttribute('aria-label', on ? 'Done moving the map. Scrolling the page resumes.' : 'Move map. Dragging scrolls the page until you choose this.');
  }

  function drawMarkers() {
    if (!inst.map || !inst.layer) return;
    const focused = document.activeElement?.dataset?.dishPin;
    inst.layer.clearLayers(); inst.markers.clear();
    model.mapped.forEach(item => {
      const marker = L.marker(item.latlng, {
        icon: dishMapMarkerIcon(item), keyboard: true, title: placeAccessibleName(item.row), riseOnHover: true,
      }).addTo(inst.layer);
      inst.markers.set(item.row.id, marker);
      marker.bindTooltip(el('span', '', placeAccessibleName(item.row)), { direction: 'top', offset: [0, -38] });
      const node = marker.getElement();
      if (node) {
        node.dataset.dishPin = item.row.id;
        node.setAttribute('role', 'button');
        node.setAttribute('aria-label', 'View ' + placeAccessibleName(item.row) + ', pin ' + item.number);
        node.addEventListener('keydown', event => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault(); event.stopPropagation();
          if (!event.repeat) select(item.row.id, { reveal: true, focusSummary: true });
        });
        if (item.row.id === focused) node.focus({ preventScroll: true });
      }
      // A click with no pointer (detail 0) is a keyboard or assistive-technology activation.
      marker.on('click', event => select(item.row.id, { reveal: true, focusSummary: event.originalEvent?.detail === 0 }));
    });
    highlight();
  }

  function highlight() {
    inst.markers.forEach((marker, id) => {
      const node = marker.getElement();
      if (!node) return;
      node.classList.toggle('selected', id === inst.selected);
      node.setAttribute('aria-pressed', String(id === inst.selected));
      marker.setZIndexOffset(id === inst.selected ? 600 : 0);
    });
    rows.querySelectorAll('[data-place]').forEach(node => {
      const on = node.dataset.place === inst.selected;
      node.classList.toggle('selected', on);
      node.querySelector('button')?.setAttribute('aria-pressed', String(on));
    });
  }

  function ensureVisible(id) {
    const item = model.mapped.find(entry => entry.row.id === id);
    if (!item || !inst.map) return;
    // Keep the camera (and zoom) unless the pin is outside the comfortable area.
    if (!inst.map.getBounds().pad(-0.1).contains(item.latlng)) inst.map.panTo(item.latlng, { animate: false });
  }

  function renderRow(row, number) {
    const article = el('article', 'map-place-row dish-map-row');
    article.dataset.place = row.id;
    // event.detail is 0 for keyboard and assistive-technology activation: focus then follows the summary.
    const open = button('', 'map-place-open', event => select(row.id, { reveal: true, keyboard: event.detail === 0 }));
    const badge = number
      ? el('span', 'map-row-number' + (isCafe(row) ? ' cafe-number' : '') + (row.kind === 'drinks' ? ' drinks-number' : ''), String(number))
      : el('span', 'map-row-unpinned');
    if (!number) badge.append(icon('info'));
    badge.setAttribute('aria-hidden', 'true');
    const copy = el('span', 'map-row-copy');
    copy.append(el('strong', '', row.name));
    copy.append(el('span', 'map-row-area', labels[row.area] || row.area));
    // Branches and address-only rows are identified by their address.
    if (row.brandGroup || !number) copy.append(el('span', 'map-row-note', row.address));
    const distance = hotelDistanceLabel(row);
    if (distance) copy.append(el('span', 'hotel-distance', distance));
    const price = associationPrice(config.joins.get(row.id));
    if (price) copy.append(el('span', 'price-estimate', price));
    if (!number) copy.append(el('span', 'map-row-note', 'Address only · map pin not confirmed'));
    open.append(badge, copy);
    open.setAttribute('aria-label', 'View ' + placeAccessibleName(row) + (number ? ', pin ' + number : ', address only'));
    open.setAttribute('aria-pressed', 'false');
    const actions = el('div', 'map-row-actions');
    const go = link('Directions', directions(row), 'map-directions');
    go.setAttribute('aria-label', 'Directions to ' + placeAccessibleName(row));
    actions.append(el('span', 'map-row-source', row.recommendationType === 'personal' ? 'Personal pick' : 'Researched suggestion'), go);
    article.append(open, actions);
    return article;
  }

  function renderRows() {
    byId = new Map();
    rows.replaceChildren();
    // One list in the visitor's chosen order; pin numbers come from the mapped subset.
    model.ordered.forEach(item => { byId.set(item.row.id, item); rows.append(renderRow(item.row, item.number)); });
    rowsTitle.textContent = 'All ' + model.total + (model.total === 1 ? ' location' : ' locations');
    const mapped = model.mapped.length;
    count.textContent = mapped === model.total ? mapped + (mapped === 1 ? ' location' : ' locations') + ' on the map'
      : mapped + ' of ' + model.total + ' locations on the map · ' + (model.total - mapped) + ' address only';
    canvas.setAttribute('aria-label', 'Map of ' + mapped + (mapped === 1 ? ' place' : ' places') + ' to try ' + config.dish.name);
  }

  function renderSelected() {
    selectedBox.replaceChildren();
    const item = inst.selected && byId.get(inst.selected);
    if (!item) { selectedBox.append(el('p', 'muted dish-map-hint', 'Select a numbered pin, or a place below, to see it here.')); return; }
    const row = item.row, join = config.joins.get(row.id);
    const head = el('div', 'dish-map-selected-head');
    const title = el('h4', '', row.name); title.tabIndex = -1;
    head.append(el('p', 'dish-map-kicker', (item.number ? 'Pin ' + item.number + ' · ' : '') + (row.recommendationType === 'personal' ? 'Personal pick' : 'Researched suggestion')), title);
    selectedBox.append(head, el('p', 'muted', labels[row.area] || row.area));
    if (row.brandGroup || !item.number) selectedBox.append(el('p', 'dish-map-caption', row.address));
    const distance = hotelDistanceLabel(row);
    if (distance) selectedBox.append(el('p', 'hotel-distance', distance));
    if (join?.orderNote) selectedBox.append(el('p', 'muted dish-map-order', join.orderNote));
    const price = associationPrice(join, join?.orderNote);
    if (price) selectedBox.append(el('p', 'price-estimate', price));
    if (!item.number) selectedBox.append(el('p', 'dish-map-caption', 'Pin not confirmed. Directions use the place name and address.'));
    if (item.sharedWith?.length) {
      const choices = el('div', 'same-location-choices');
      choices.append(el('p', 'muted', 'Also at this location'));
      item.sharedWith.forEach(id => {
        const other = byId.get(id)?.row;
        if (other) choices.append(button(other.name + (other.brandGroup ? ' · ' + other.address : ''), 'secondary', () => select(id, { reveal: true, focusSummary: true })));
      });
      selectedBox.append(choices);
    }
    const actions = el('div', 'actions');
    const details = button('Details', 'secondary', () => { persist(); config.open(row.id); });
    // Back from this place returns focus here (see revealBranchControl).
    details.dataset.openKind = 'place'; details.dataset.openId = row.id;
    details.setAttribute('aria-label', 'Details for ' + placeAccessibleName(row));
    const go = link('Directions', directions(row), 'primary');
    go.setAttribute('aria-label', 'Directions to ' + placeAccessibleName(row));
    actions.append(go, details);
    selectedBox.append(actions);
    if (inst.origin === row.id) selectedBox.append(button('Back to list', 'text-button dish-map-back', () => backToRow(row.id)));
  }

  // The summary sits under the map. If it is out of view, bring it back: from a
  // row, show the map with the highlighted pin and its summary together.
  // The dish tabs are sticky at the top of the scrolling dialog body; content must clear them.
  const stickyHeight = () => { const tabs = $('detail-body')?.querySelector('.dish-tabs'); return tabs ? tabs.getBoundingClientRect().height + 8 : 0; };
  const fullyVisible = node => {
    const port = $('detail-body')?.getBoundingClientRect(), box = node.getBoundingClientRect();
    return !port || !box.height || (box.top >= port.top + stickyHeight() && box.bottom <= port.bottom);
  };
  const bringIntoView = (node, block) => { node.style.scrollMarginTop = stickyHeight() + 'px'; node.scrollIntoView({ block, behavior: 'instant' }); };
  const keepInView = (node, block) => { if (!fullyVisible(node)) bringIntoView(node, block); };
  function keepSelectionInView() {
    if (fullyVisible(selectedBox)) return;
    const port = $('detail-body').getBoundingClientRect(), map = frame.getBoundingClientRect(), box = selectedBox.getBoundingClientRect();
    // Prefer the map with its highlighted pin and the summary together; otherwise the summary alone.
    if (box.bottom - map.top <= port.height - stickyHeight()) bringIntoView(frame, 'start');
    else bringIntoView(selectedBox, box.height > port.height - stickyHeight() ? 'start' : 'nearest');
  }
  // Return focus to the row a selection came from, clear of the sticky tabs.
  function backToRow(id) {
    const target = rows.querySelector('[data-place="' + id + '"] .map-place-open');
    if (!target) return;
    target.focus({ preventScroll: true });
    keepInView(target, 'nearest');
  }

  function select(id, options = {}) {
    if (!byId.has(id)) return;
    inst.selected = id; inst.origin = options.keyboard ? id : null; // pointer users can simply scroll back
    renderSelected(); highlight();
    live.textContent = 'Selected ' + placeAccessibleName(byId.get(id).row);
    if (options.reveal) { ensureVisible(id); keepSelectionInView(); }
    if (options.focusSummary || options.keyboard) selectedBox.querySelector('h4')?.focus({ preventScroll: true });
    persist();
  }

  function fit() {
    const points = model.mapped.map(item => item.latlng);
    if (!points.length) return;
    if (inst.view) { inst.map.setView([inst.view[0], inst.view[1]], inst.view[2], { animate: false }); return; }
    if (hotel && points.some(p => (GuideCore.distance({ lat: p[0], lng: p[1] }, hotel) ?? Infinity) <= 3)) points.push([hotel.lat, hotel.lng]);
    const bounds = L.latLngBounds(points);
    // A single pin, or venues that share one coordinate, get a neighbourhood zoom.
    if (bounds.getSouthWest().equals(bounds.getNorthEast())) inst.map.setView(points[0], 16, { animate: false });
    else inst.map.fitBounds(bounds, { padding: [40, 44], maxZoom: 16, animate: false });
  }

  function dishMapRaster() {
    const layer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    });
    layer.on('tileerror', () => { if (inst.raster === layer && inst.map?.hasLayer(layer)) { inst.tileFailed = true; updateStatus(); } });
    return layer;
  }

  function useRaster(reason) {
    clearTimeout(inst.glTimer);
    if (!inst.map) return;
    if (!inst.raster) {
      inst.tileFailed = false;
      try { inst.raster = dishMapRaster().addTo(inst.map); } catch (_) { inst.tileFailed = true; }
    }
    dishMapRemoveLayer(inst.map, inst.vector); inst.vector = null;
    inst.note = reason || 'Street map · OpenStreetMap';
    updateStatus();
  }

  async function startBasemap(token) {
    inst.raster = null; inst.vector = null; inst.tileFailed = false;
    if (!dishMapVectorAllowed() || !webglAvailable()) { useRaster('Street map · OpenStreetMap'); return; }
    // A usable street map is on screen while the detailed style loads.
    try { inst.raster = dishMapRaster().addTo(inst.map); } catch (_) { inst.tileFailed = true; }
    inst.note = 'Loading the detailed map…'; updateStatus();
    inst.glTimer = setTimeout(() => { if (alive(token)) useRaster('Street map · OpenStreetMap'); }, 12000);
    const abort = inst.fetchAbort = new AbortController();
    try {
      const [response] = await Promise.all([fetch('https://tiles.openfreemap.org/styles/liberty', { signal: abort.signal }), loadVector()]);
      if (!alive(token)) return;
      if (!response.ok) throw Error('Style unavailable');
      const style = simplifyStyle(await response.json(), 'liberty');
      if (!alive(token)) return;
      if (!Array.isArray(style.layers) || !style.layers.length) throw Error('Invalid style');
      const layer = L.maplibreGL({ style, attribution, interactive: false, attributionControl: { customAttribution: attribution } });
      inst.vector = layer; layer.addTo(inst.map);
      const gl = layer.getMaplibreMap();
      const ready = () => {
        if (!alive(token) || inst.vector !== layer) return;
        clearTimeout(inst.glTimer);
        dishMapRemoveLayer(inst.map, inst.raster); inst.raster = null;
        inst.tileFailed = false; inst.note = 'Map: OpenFreeMap'; updateStatus();
      };
      gl.once('load', ready);
      gl.on('error', () => { if (alive(token) && inst.vector === layer) useRaster('Street map · OpenStreetMap'); });
      if (gl.loaded()) ready();
    } catch (_) {
      if (alive(token)) useRaster('Street map · OpenStreetMap');
    }
  }

  async function mount() {
    if (inst.destroyed || inst.map || inst.mounting || !model.mapped.length) return;
    const token = ++inst.token;
    inst.mounting = true; inst.failed = false;
    canvas.replaceChildren(el('div', 'map-loading', 'Loading the map…'));
    updateStatus();
    try {
      await loadLeaflet();
      if (!alive(token)) return;
      canvas.replaceChildren();
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const touch = window.matchMedia('(pointer: coarse)').matches;
      // On touch screens a one-finger drag scrolls the dialog until "Move map" is chosen.
      const map = L.map(canvas, {
        zoomControl: true, attributionControl: true, scrollWheelZoom: false, minZoom: 10, maxZoom: 19,
        dragging: !touch, touchZoom: !touch, zoomAnimation: !reduce, fadeAnimation: !reduce, markerZoomAnimation: !reduce,
      });
      inst.map = map; inst.mounting = false;
      // Leaflet focuses its container on mousedown and then scrolls the page back, but not this
      // dialog. The dialog scrolled mid-press, the pin moved from under the pointer and the click
      // was lost (Chromium, 320×640). Focusing the container first, without scrolling, makes
      // Leaflet's handler stand down. Keyboard focus on pins is untouched.
      canvas.addEventListener('mousedown', () => { if (document.activeElement !== canvas) canvas.focus({ preventScroll: true }); }, true);
      inst.layer = L.layerGroup().addTo(map);
      move.hidden = !touch;
      setMoving(false);
      fit();
      canvas.classList.toggle('pins-compact', map.getZoom() <= 14);
      map.on('zoomend', () => canvas.classList.toggle('pins-compact', map.getZoom() <= 14));
      map.on('moveend', () => {
        inst.view = currentView();
        clearTimeout(inst.rememberTimer);
        inst.rememberTimer = setTimeout(persist, 400);
      });
      if (hotel) {
        inst.hotelMarker = L.marker([hotel.lat, hotel.lng], { icon: hotelMarkerIcon(), interactive: false, keyboard: false, zIndexOffset: 800 }).addTo(map);
        inst.hotelMarker.getElement()?.setAttribute('aria-hidden', 'true');
      }
      // A restored camera is kept exactly as the visitor left it; a fresh fit shows every pin.
      drawMarkers();
      startBasemap(token);
    } catch (_) {
      if (!alive(token)) return;
      teardown();
      inst.failed = true;
      canvas.replaceChildren(el('div', 'map-unavailable', 'The map could not load. Every place is still listed below, with Google Maps directions.'));
      updateStatus();
    }
  }

  // Release the renderer, layers, timers and in-flight requests. Selection and
  // the last camera are kept so the map can be shown again.
  function teardown() {
    const map = inst.map;
    if (map) inst.view = currentView();
    inst.token++; inst.mounting = false;
    clearTimeout(inst.glTimer); clearTimeout(inst.rememberTimer);
    inst.glTimer = inst.rememberTimer = null;
    inst.fetchAbort?.abort(); inst.fetchAbort = null;
    if (map) {
      dishMapRemoveLayer(map, inst.vector);
      try { map.remove(); } catch (_) { /* a failed renderer may already be gone */ }
    }
    inst.map = inst.layer = inst.raster = inst.vector = inst.hotelMarker = null;
    inst.markers.clear(); inst.tileFailed = false; inst.note = '';
    move.hidden = true;
    // Leaflet leaves its classes and tabindex behind; an unmounted frame must not be focusable.
    canvas.className = 'dish-map-canvas'; canvas.removeAttribute('tabindex');
    canvas.replaceChildren();
    updateStatus();
  }

  function evaluate() {
    if (inst.destroyed) return;
    const visible = root.isConnected && !root.hidden && canvas.clientWidth > 0 && canvas.clientHeight > 0;
    if (!visible) { if (inst.map || inst.mounting) teardown(); return; }
    if (!inst.map) { if (!inst.mounting && !inst.failed) mount(); return; }
    inst.map.invalidateSize({ pan: false });
    if (inst.selected) ensureVisible(inst.selected);
  }
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(evaluate);
  observer?.observe(canvas);
  const view = {
    root,
    // Explicit calls keep show/hide deterministic; the observer covers tab
    // switches, dialog open/close and orientation changes.
    setVisible(on) { root.hidden = !on; if (on) { inst.failed = false; evaluate(); } else teardown(); },
    refresh() {
      model = GuideCore.dishMapModel(config.rows(), mapPosition);
      renderRows();
      if (inst.selected && !byId.has(inst.selected)) inst.selected = null;
      renderSelected(); drawMarkers(); highlight();
    },
    destroy() {
      if (inst.destroyed) return;
      teardown(); inst.destroyed = true;
      observer?.disconnect();
    },
    // Called when the visitor chooses Map: show the whole map, not just its top edge.
    // The focused switch must stay clear of the sticky tabs, so it is brought back after the map.
    reveal() {
      if (root.hidden) return;
      keepInView(frame, 'nearest');
      const active = document.activeElement;
      if (active && active !== document.body && $('detail-body')?.contains(active)) keepInView(active, 'nearest');
    },
    isMounted: () => !!inst.map,
    camera: currentView,
  };
  renderRows();
  // A lone pin is shown at once; otherwise selection waits for the visitor.
  if (!inst.selected && model.mapped.length === 1) inst.selected = model.mapped[0].row.id;
  if (inst.selected && !byId.has(inst.selected)) inst.selected = null;
  renderSelected(); highlight();
  dishMapActive = view;
  return view;
}
