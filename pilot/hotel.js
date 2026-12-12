'use strict';

// A visitor's accommodation never becomes a public place, route, or shared URL.
const HOTEL_KEY = 'taste-hotel';
const HOTEL_GLYPH = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5v15M21 12v8M3 17h18M3 9h5v8M8 12h10a3 3 0 0 1 3 3v2"/></svg>';
let hotel = null;
let hotelMarker = null;
let hotelDraftMarker = null;
let hotelEditor = null;
let hotelPlacement = false;
let hotelSessionOnly = false;

function validHotel(h) {
  return !!h && typeof h.name === 'string' && h.name.trim().length > 0 &&
    h.name.length <= 100 && validMapCoordinates(h);
}

function cleanHotel(h) {
  return {name: h.name.trim(), lat: Number(h.lat.toFixed(6)), lng: Number(h.lng.toFixed(6))};
}

function sameHotel(a, b) {
  return a === null && b === null || validHotel(a) && validHotel(b) &&
    a.name === b.name && a.lat === b.lat && a.lng === b.lng;
}

function restoreHotel() {
  try {
    const value = JSON.parse(localStorage.getItem(HOTEL_KEY) || 'null');
    hotel = validHotel(value) ? cleanHotel(value) : null;
    hotelSessionOnly = false;
  } catch (_) {
    hotel = null;
    hotelSessionOnly = true;
  }
}

function writeHotelStorage(value) {
  try {
    localStorage.setItem(HOTEL_KEY, JSON.stringify(value));
    return sameHotel(value, JSON.parse(localStorage.getItem(HOTEL_KEY) || 'null'));
  } catch (_) { return false; }
}

function parseHotelLocation(raw) {
  const text = String(raw || '').trim();
  const number = '[+-]?(?:[0-9]+(?:\\.[0-9]+)?|\\.[0-9]+)';
  const pair = new RegExp('^\\s*(' + number + ')\\s*,\\s*(' + number + ')\\s*$');
  const accept = match => {
    if (!match) return null;
    const point = {lat: Number(match[1]), lng: Number(match[2])};
    return validMapCoordinates(point) ? point : null;
  };
  if (pair.test(text)) return accept(text.match(pair));
  try {
    const url = new URL(text);
    if (url.protocol !== 'https:' || url.username || url.password ||
        !/(^|\.)google\.(?:com|com\.vn|co\.uk|de|fr|com\.au|co\.jp|ca)$/.test(url.hostname)) return null;
    // A place coordinate is more precise than the URL's camera/viewport centre.
    const path = decodeURIComponent(url.pathname + url.search + url.hash);
    const dataPin = path.match(/!3d([+-]?[0-9.]+)!4d([+-]?[0-9.]+)/);
    if (dataPin) return accept(dataPin);
    for (const key of ['query', 'q', 'll', 'destination']) {
      const value = url.searchParams.get(key);
      if (value && pair.test(value)) return accept(value.match(pair));
    }
    return accept(path.match(/@([+-]?[0-9.]+),([+-]?[0-9.]+)(?:[,/]|$)/));
  } catch (_) { return null; }
}

function hotelLocationIsViewport(raw) {
  try {
    const url = new URL(String(raw).trim());
    const path = decodeURIComponent(url.pathname + url.search + url.hash);
    if (/!3d[+-]?[0-9.]+!4d[+-]?[0-9.]+/.test(path)) return false;
    for (const key of ['query', 'q', 'll', 'destination']) {
      if (/^\s*[+-]?[0-9.]+\s*,\s*[+-]?[0-9.]+\s*$/.test(url.searchParams.get(key) || '')) return false;
    }
    return /@[+-]?[0-9.]+,[+-]?[0-9.]+(?:[,/]|$)/.test(path);
  } catch (_) { return false; }
}

function hotelDistance(p) {
  if (!hotel) return null;
  const position = mapPosition(p);
  if (!position) return null;
  const rad = degrees => degrees * Math.PI / 180;
  const lat = rad(position.latlng[0] - hotel.lat);
  const lng = rad(position.latlng[1] - hotel.lng);
  const a = Math.sin(lat / 2) ** 2 + Math.cos(rad(hotel.lat)) *
    Math.cos(rad(position.latlng[0])) * Math.sin(lng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, a)));
}

// Sort choices for places. Distance needs a hotel reference; without one it is
// neither offered nor applied, and unknown positions always sort last.
const placeSortOptions = () => [['recommended', 'Recommended'], ['name', 'A–Z'], ...(hotel ? [['distance', 'Nearest to my hotel']] : [])];
const placeSortMode = value => value === 'distance' && !hotel ? 'recommended' : ['name', 'distance'].includes(value) ? value : 'recommended';

function hotelDistanceLabel(p) {
  const distance = hotelDistance(p);
  if (distance === null) return '';
  const label = distance < .05 ? 'Under 50 m' : distance < 1 ? Math.round(distance * 20) * 50 + ' m' : distance.toFixed(1) + ' km';
  return label + ' from hotel · straight line';
}

function hotelMarkerIcon(draft = false) {
  return L.divIcon({
    className: 'hotel-marker' + (draft ? ' hotel-draft-marker' : ''),
    html: '<span class="hotel-pin">' + HOTEL_GLYPH + '</span>',
    iconSize: [44, 50], iconAnchor: [22, 46],
  });
}

function syncHotelMarker() {
  if (hotelMarker) { hotelMarker.remove(); hotelMarker = null; }
  if (!liveMap || !hotel) return;
  hotelMarker = L.marker([hotel.lat, hotel.lng], {
    icon: hotelMarkerIcon(), title: hotel.name, keyboard: true, zIndexOffset: 800,
  }).addTo(liveMap);
  hotelMarker.bindTooltip(el('span', '', hotel.name), {direction: 'top', offset: [0, -42]});
  const node = hotelMarker.getElement();
  node?.setAttribute('aria-label', 'My hotel: ' + hotel.name);
  node?.setAttribute('role', 'button');
  node?.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault(); event.stopPropagation();
      if (!event.repeat && !hotelPlacement) openHotel();
    }
  });
  hotelMarker.on('click', () => { if (!hotelPlacement) openHotel(); });
}

function syncHotelDraftMarker() {
  if (hotelDraftMarker) { hotelDraftMarker.remove(); hotelDraftMarker = null; }
  if (!liveMap || !hotelEditor?.location || hotelPlacement) return;
  const location = hotelEditor.location;
  hotelDraftMarker = L.marker([location.lat, location.lng], {
    icon: hotelMarkerIcon(true), keyboard: false, interactive: false, zIndexOffset: 850,
  }).addTo(liveMap);
  hotelDraftMarker.bindTooltip(el('span', '', 'Hotel location to save'), {direction: 'top', offset: [0, -42]});
}

function hotelDirections() {
  if (!hotel) return '';
  return 'https://www.google.com/maps/dir/?' + new URLSearchParams({api: '1', destination: hotel.lat + ',' + hotel.lng});
}

function hotelControlMessage(text) {
  const message = $('hotel-message');
  if (message) { message.textContent = text; message.hidden = !text; }
}

function renderHotelControls() {
  const root = $('hotel-controls');
  if (!root || hotelEditor) return;
  root.classList.remove('editing');
  const top = el('div', 'hotel-top');
  const symbol = el('span', 'hotel-symbol');
  symbol.innerHTML = HOTEL_GLYPH;
  const label = el('div', 'hotel-name');
  label.append(el('strong', '', hotel ? hotel.name : 'My hotel'));
  if (!hotel) label.append(el('span', 'hotel-subtitle', 'A base for your day'));
  const action = button(hotel ? 'Edit' : 'Set hotel', 'hotel-edit', openHotel);
  action.id = 'hotel-edit-toggle';
  action.setAttribute('aria-label', hotel ? 'Edit my hotel' : 'Set my hotel');
  top.append(symbol, label);
  if (hotel) {
    const center = button('Centre', 'hotel-centre', () => {
      if (!liveMap) { hotelControlMessage('The map is unavailable. Directions still work.'); return; }
      liveMap.setView([hotel.lat, hotel.lng], 16, {animate: false});
      $('street-map').scrollIntoView({block: 'center', behavior: 'instant'});
      hotelMarker?.openTooltip();
    });
    center.setAttribute('aria-label', 'Centre map on my hotel');
    const back = link('Directions', hotelDirections(), 'hotel-back');
    back.setAttribute('aria-label', 'Directions to my hotel in Google Maps');
    // Said next to the link: this deliberate export sends the saved coordinates to Google.
    back.title = 'Opens Google Maps with your hotel’s coordinates as the destination';
    back.setAttribute('aria-description', back.title);
    top.append(center, back);
  }
  top.append(action);
  const message = el('p', 'hotel-message');
  message.id = 'hotel-message';
  message.setAttribute('role', 'status');
  message.hidden = true;
  root.replaceChildren(top, message);
  if (hotel && hotelSessionOnly) hotelControlMessage('Available for this session. Browser storage is unavailable.');
}

function openHotel() {
  if (S.view !== 'map') setView('map');
  if (!mapBuilt) buildMap();
  if (currentRoute?.pin || currentRoute?.kind) navigate({view: 'map'}, true);
  if (hotelEditor) { $('hotel-name-input')?.focus(); return; }
  hotelEditor = {location: hotel ? {lat: hotel.lat, lng: hotel.lng} : null, message: ''};
  const root = $('hotel-controls');
  root.classList.add('editing');
  const heading = el('div', 'hotel-editor-heading');
  const title = el('strong', '', hotel ? 'Edit your hotel' : 'Add your hotel');
  const close = button('×', 'icon-button', () => cancelHotelEdit());
  close.setAttribute('aria-label', 'Cancel hotel editing');
  heading.append(title, close);
  const form = el('form', 'hotel-form');
  form.id = 'hotel-form';
  const label = el('label', 'hotel-name-field', 'Name (optional)');
  const name = el('input');
  name.id = 'hotel-name-input';
  name.name = 'hotel-name';
  name.type = 'text'; name.maxLength = 100; name.autocomplete = 'off';
  name.placeholder = 'My hotel'; name.value = hotel?.name || '';
  label.append(name);
  const locationActions = el('div', 'hotel-location-actions');
  const choose = button('Choose on map', 'secondary', startHotelPlacement);
  choose.id = 'hotel-choose-map';
  const locate = button('Use my location', 'secondary', useCurrentHotelLocation);
  locate.id = 'hotel-use-location';
  locationActions.append(choose, locate);
  const locationStatus = el('p', 'hotel-location-summary');
  locationStatus.id = 'hotel-location-summary';
  const advanced = el('details', 'hotel-advanced');
  advanced.append(el('summary', '', 'Paste a map link or coordinates'));
  const pasteLabel = el('label', '', 'Map link or latitude, longitude');
  const paste = el('input');
  paste.id = 'hotel-location-input';
  paste.name = 'hotel-location';
  paste.type = 'text'; paste.inputMode = 'text';
  paste.placeholder = '16.06, 108.24'; paste.autocomplete = 'off';
  pasteLabel.append(paste);
  const apply = button('Use this location', 'secondary', () => {
    const point = parseHotelLocation(paste.value);
    if (!point) {
      hotelEditor.message = 'Use coordinates in the Da Nang area or a full Google Maps link containing a location. Short share links need to be opened in Google Maps first.';
      renderHotelEditorStatus();
      paste.focus();
      return;
    }
    setHotelDraft(point, hotelLocationIsViewport(paste.value)
      ? 'This link gives the map centre, which may differ from the hotel entrance. Check or adjust the pin before saving.'
      : 'Location selected. Check the pin, then save your hotel.');
  });
  advanced.append(pasteLabel, apply);
  const buttons = el('div', 'hotel-actions');
  const save = el('button', 'primary', 'Save hotel');
  save.type = 'submit'; save.id = 'hotel-save';
  buttons.append(save, button('Cancel', 'secondary', () => cancelHotelEdit()));
  if (hotel) buttons.append(button('Remove hotel', 'hotel-remove', removeHotel));
  const message = el('p', 'hotel-editor-message');
  message.id = 'hotel-editor-message';
  message.setAttribute('role', 'status');
  const privacy = el('p', 'hotel-privacy', 'Saved only in this browser, and never in the page address or a copied shortlist. Directions send your hotel’s coordinates to Google Maps. The map loads tiles for the area it shows.');
  form.append(label, locationActions, locationStatus, advanced, buttons, message, privacy);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!hotelEditor || !validMapCoordinates(hotelEditor.location)) {
      if (hotelEditor) hotelEditor.message = 'Choose your hotel location first.';
      renderHotelEditorStatus();
      return;
    }
    const next = cleanHotel({name: name.value.trim() || 'My hotel', ...hotelEditor.location});
    if (!validHotel(next)) { hotelEditor.message = 'Enter a name up to 100 characters and a location in the Da Nang area.'; renderHotelEditorStatus(); return; }
    hotel = next;
    hotelSessionOnly = !writeHotelStorage(next);
    finishHotelEdit();
    syncHotelMarker();
    renderHotelControls();
    refreshFilter(); refreshPlaces(); refreshHotelDistances();
    if (liveMap) liveMap.setView([next.lat, next.lng], Math.max(liveMap.getZoom(), 15), {animate: false});
    hotelControlMessage(hotelSessionOnly ? 'Saved for this session only. Browser storage is unavailable.' : 'Hotel saved on this device.');
    $('hotel-edit-toggle')?.focus({preventScroll: true});
  });
  root.replaceChildren(heading, form);
  syncHotelDraftMarker();
  renderHotelEditorStatus();
  name.focus({preventScroll: true});
  root.scrollIntoView({block: 'nearest', behavior: 'instant'});
}

function editHotel() { openHotel(); }

function renderHotelEditorStatus() {
  if (!hotelEditor) return;
  const hasLocation = validMapCoordinates(hotelEditor.location);
  const summary = $('hotel-location-summary');
  if (summary) summary.textContent = hasLocation ? 'Location selected · ready to save' : 'Choose a spot on the map, or use your current location.';
  const save = $('hotel-save');
  if (save) save.disabled = !hasLocation || hotelPlacement;
  const message = $('hotel-editor-message');
  if (message) { message.textContent = hotelEditor.message; message.hidden = !hotelEditor.message; }
}

function setHotelDraft(point, message) {
  if (!hotelEditor || !validMapCoordinates(point)) return;
  hotelEditor.location = {lat: Number(point.lat.toFixed(6)), lng: Number(point.lng.toFixed(6))};
  hotelEditor.message = message || '';
  syncHotelDraftMarker();
  if (liveMap) liveMap.setView([point.lat, point.lng], 17, {animate: false});
  renderHotelEditorStatus();
}

function startHotelPlacement() {
  if (!hotelEditor) return;
  if (!liveMap || tileFailed) {
    hotelEditor.message = 'The map is unavailable. You can paste a map link or coordinates below, or retry the map.';
    renderHotelEditorStatus();
    return;
  }
  hotelPlacement = true;
  closeCompact();
  if (hotelDraftMarker) { hotelDraftMarker.remove(); hotelDraftMarker = null; }
  $('map-frame').classList.add('choosing-hotel');
  const panel = $('hotel-placement');
  const instruction = el('p', '', 'Move or tap the map to place your hotel.');
  const actions = el('div', 'hotel-placement-actions');
  actions.append(button('Use this spot', 'primary', () => {
    const center = liveMap?.getCenter();
    if (!center || !validMapCoordinates(center)) {
      const note = $('hotel-placement-message');
      if (note) note.textContent = 'Choose a location in the Da Nang area.';
      return;
    }
    stopHotelPlacement(false);
    setHotelDraft(center, 'Location selected. Save your hotel to keep it.');
    $('hotel-controls').scrollIntoView({block: 'nearest', behavior: 'instant'});
    $('hotel-save')?.focus({preventScroll: true});
  }), button('Cancel', 'secondary', () => stopHotelPlacement()));
  const note = el('p', 'hotel-placement-note'); note.id = 'hotel-placement-message'; note.setAttribute('role', 'status');
  panel.replaceChildren(instruction, actions, note);
  panel.hidden = false;
  $('hotel-crosshair').hidden = false;
  if (hotelEditor.location) liveMap.setView([hotelEditor.location.lat, hotelEditor.location.lng], 17, {animate: false});
  liveMap.invalidateSize({pan: false});
  updateHotelPlacement();
  renderHotelEditorStatus();
  // On phones the confirmation controls follow the canvas instead of covering
  // it. Align the combined surface so both the crosshair and buttons are usable.
  (window.innerWidth <= 649 ? $('map-frame') : $('street-map')).scrollIntoView({block: window.innerWidth <= 649 ? 'start' : 'center', behavior: 'instant'});
  panel.querySelector('button')?.focus({preventScroll: true});
}

function updateHotelPlacement() {
  if (!hotelPlacement || !liveMap) return;
  const crosshair = $('hotel-crosshair');
  const canvas = $('street-map');
  if (!crosshair || !canvas) return;
  crosshair.style.left = canvas.offsetLeft + canvas.clientWidth / 2 + 'px';
  crosshair.style.top = canvas.offsetTop + canvas.clientHeight / 2 + 'px';
}

function stopHotelPlacement(restoreFocus = true) {
  hotelPlacement = false;
  $('map-frame')?.classList.remove('choosing-hotel');
  if ($('hotel-placement')) $('hotel-placement').hidden = true;
  if ($('hotel-crosshair')) $('hotel-crosshair').hidden = true;
  syncHotelDraftMarker();
  renderHotelEditorStatus();
  if (restoreFocus) {
    const control = $('hotel-choose-map');
    control?.scrollIntoView({block: 'nearest', behavior: 'instant'});
    control?.focus({preventScroll: true});
  }
}

window.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || event.defaultPrevented || !hotelPlacement || document.querySelector('dialog[open]')) return;
  event.preventDefault(); event.stopPropagation();
  stopHotelPlacement();
});

function finishHotelEdit() {
  hotelEditor = null;
  stopHotelPlacement(false);
  if (hotelDraftMarker) { hotelDraftMarker.remove(); hotelDraftMarker = null; }
}

function cancelHotelEdit(restoreFocus = true) {
  if (!hotelEditor && !hotelPlacement) return;
  finishHotelEdit();
  renderHotelControls();
  if (restoreFocus) $('hotel-edit-toggle')?.focus({preventScroll: true});
}

function removeHotel() {
  hotel = null;
  const persisted = writeHotelStorage(null);
  hotelSessionOnly = !persisted;
  finishHotelEdit();
  syncHotelMarker();
  if (S.mapSort === 'distance') S.mapSort = 'recommended';
  renderHotelControls(); refreshFilter(); refreshPlaces(); refreshHotelDistances();
  hotelControlMessage(persisted ? 'Hotel removed from this device.' : 'Removed for this session. Browser storage is unavailable, so a previously saved hotel may return after reload.');
  $('hotel-edit-toggle')?.focus({preventScroll: true});
}

function useCurrentHotelLocation() {
  if (!hotelEditor) return;
  if (!navigator.geolocation) {
    hotelEditor.message = 'Location is unavailable in this browser. Choose a point on the map instead.';
    renderHotelEditorStatus(); return;
  }
  const editor = hotelEditor;
  editor.message = 'Waiting for your location permission…';
  renderHotelEditorStatus();
  const control = $('hotel-use-location');
  if (control) control.disabled = true;
  navigator.geolocation.getCurrentPosition(position => {
    if (hotelEditor !== editor) return;
    if (control) control.disabled = false;
    const point = {lat: position.coords.latitude, lng: position.coords.longitude};
    if (!validMapCoordinates(point)) {
      editor.message = 'Your current location is outside the Da Nang area. Choose your hotel on the map instead.';
      renderHotelEditorStatus(); return;
    }
    setHotelDraft(point, position.coords.accuracy > 150 ? 'Your location is approximate. Adjust it on the map before saving.' : 'Current location selected. Check that this is your hotel, then save.');
  }, () => {
    if (hotelEditor !== editor) return;
    if (control) control.disabled = false;
    editor.message = 'Could not get your location. Choose on the map or paste coordinates instead.';
    renderHotelEditorStatus();
  }, {enableHighAccuracy: true, timeout: 10000, maximumAge: 60000});
}

function refreshHotelDistances() {
  window.dispatchEvent(new CustomEvent('taste:hotel-change'));
}

window.addEventListener('storage', event => {
  if (event.key !== HOTEL_KEY && event.key !== null) return;
  try {
    const value = JSON.parse(event.newValue || 'null');
    hotel = validHotel(value) ? cleanHotel(value) : null;
  } catch (_) { hotel = null; }
  hotelSessionOnly = false;
  syncHotelMarker();
  if (!hotelEditor) renderHotelControls();
  if (!hotel && S.mapSort === 'distance') S.mapSort = 'recommended';
  if (mapBuilt) { refreshFilter(); refreshPlaces(); }
  refreshHotelDistances();
});
