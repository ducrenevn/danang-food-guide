'use strict';

const $ = id => document.getElementById(id);
const norm = GuideCore.normalize;
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};
const button = (text, cls, action) => {
  const node = el('button', cls, text); node.type = 'button';
  node.addEventListener('click', action); return node;
};
const link = (text, url, cls) => {
  const node = el('a', cls, text), safe = GuideCore.safeUrl(url);
  if (safe) { node.href = safe; node.target = '_blank'; node.rel = 'noopener noreferrer'; }
  return node;
};
const store = (key, value) => {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value); return localStorage.getItem(key) === value;
  } catch { return value === undefined ? null : false; }
};
const S = {
  view: 'discover', category: 'All', discoverQuery: '',
  layout: store('taste-layout') === 'list' ? 'list' : 'grid',
  library: 'places', query: '', meal: '', area: '', collection: '', venueKind: '', sort: 'recommended', dishSort: 'recommended',
  mapArea: '', mapQuery: '', mapDish: '', mapKind: '', mapSort: 'recommended', selected: null,
  expandedGroups: new Set(),
  detailKind: null, returnFocus: null, scroll: {},
  saved: new Set(GuideCore.savedKeys(store('taste-saved'))),
  dishes: [], places: [], joins: [], photos: {}, guides: { dishes: {}, terms: {} }
};
restoreHotel();
const labels = {
  'son-tra': 'Sơn Trà · beach side', 'hai-chau': 'Hải Châu · city centre',
  'an-thuong': 'An Thượng', 'my-khe': 'Mỹ Khê beach',
  'ngu-hanh-son': 'Ngũ Hành Sơn', 'hoi-an': 'Hội An', 'other': 'Other areas'
};
const mealNames = { breakfast: 'Breakfast', brunch: 'Brunch', lunch: 'Lunch', snack: 'Snack', dinner: 'Dinner', 'late-night': 'Late night' };
const eligiblePlace = GuideCore.eligiblePlace;
const dish = id => S.dishes.find(row => row.id === id);
const place = id => S.places.find(row => row.id === id);
const dishPlaces = id => S.joins.filter(row => row.dishId === id && eligiblePlace(place(row.placeId) || {}));
const placeDishes = id => S.joins.filter(row => row.placeId === id).map(row => dish(row.dishId)).filter(Boolean);
const placeAccessibleName = row => row ? row.name + (row.brandGroup && row.address ? ' · ' + row.address : '') : '';
const mealLabel = row => (row.mealTimes || []).map(value => mealNames[value] || value).join(' · ');
const countPlaces = () => S.places.filter(eligiblePlace).length;
const formatDate = value => {
  const date = new Date(value + 'T12:00:00Z');
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};
const paths = {
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/>',
  map: '<path d="m9 18-6 3V6l6-3 6 3 6-3v15l-6 3-6-3ZM9 3v15m6-12v15"/>',
  pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  heart: '<path d="M20.8 8.5c0 4.4-8.8 10-8.8 10s-8.8-5.6-8.8-10A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 8.8 2.5Z"/>',
  utensils: '<path d="M4 3v6a3 3 0 0 0 6 0V3M7 3v18M19 3c-3 2-4 5-4 9h4m0-9v18"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  bed: '<path d="M3 5v15m18-8v8M3 17h18M3 9h5v8m0-5h10a3 3 0 0 1 3 3v2"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  list: '<path d="M9 5h12M9 12h12M9 19h12"/><circle cx="4" cy="5" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="19" r="1"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  coffee: '<path d="M4 8h12v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8Zm12 1h2a3 3 0 0 1 0 6h-2M6 3v2m4-2v2m4-2v2"/>',
  leaf: '<path d="M20 3C8 2 2 7 5 15s15 4 15-12ZM5 20 15 9"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/>'
};
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [key, value] of Object.entries({ width: '20', height: '20', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false' })) svg.setAttribute(key, value);
  svg.innerHTML = paths[name] || paths.info; // Static, application-owned SVG paths only.
  return svg;
}
function withIcon(node, name) { node.prepend(icon(name)); return node; }
let toastTimer;
function announce(message) {
  // Native modal dialogs sit above document z-index layers and make outside
  // live regions inert. Each dialog has its own already-mounted status region.
  const node = document.querySelector('dialog:modal .toast') || $('toast');
  clearTimeout(toastTimer);
  document.querySelectorAll('.toast').forEach(status => { if (status !== node) status.hidden = true; });
  node.textContent = message; node.hidden = false;
  toastTimer = setTimeout(() => { node.hidden = true; }, 4200);
}
function heading(title, subtitle) {
  const root = el('div', 'hero'), text = el('div', 'hero-text');
  const h = el('h1', '', title); h.tabIndex = -1;
  text.append(h, el('p', 'muted', subtitle)); root.append(text); return root;
}
function chips(options, current, action) {
  const root = el('div', 'chips');
  options.forEach(([key, label]) => {
    const node = button(label, 'chip', () => {
      const viewId = node.closest('.view')?.id; action(key);
      const replacement = viewId && [...$(viewId).querySelectorAll('.chip')].find(item => item.dataset.chipValue === key);
      replacement?.focus({ preventScroll: true });
    });
    node.dataset.chipValue = key;
    node.setAttribute('aria-pressed', String(key === current)); root.append(node);
  });
  return root;
}
function footer() {
  const root = el('footer', 'guide-footer');
  root.append(el('span', '', 'A little local knowledge. A lot to enjoy.'), button('About this guide', 'text-button', showAbout));
  return root;
}
let aboutFocus;
function showAbout() { aboutFocus = document.activeElement; $('about').showModal(); $('about-close').focus(); }
function closeAbout() { $('about').close(); if (aboutFocus?.isConnected) aboutFocus.focus(); }
function matches(query, row) {
  if (row.kind) return GuideCore.matchesPlace(query, row, S.dishes, S.joins, labels[row.area], S.guides);
  return GuideCore.matchesDish(query, row, S.guides);
}
function photo(row, options = {}) {
  const root = el('div', 'photo'), item = S.photos[row.id];
  // A neutral mark, not a second copy of the name the card already shows.
  const fallback = el('div', 'photo-fallback');
  fallback.setAttribute('aria-hidden', 'true');
  fallback.append(icon(row.drinkKind === 'everyday' ? 'drop' : row.type === 'drink' ? 'coffee' : 'utensils'), el('small', ''));
  root.append(fallback);
  if (!item?.url && !item?.src960) { root.classList.add('missing'); return root; }
  const image = el('img'); image.alt = item.alt || row.name + ' — representative dish image';
  image.loading = options.eager ? 'eager' : 'lazy'; image.decoding = 'async';
  image.width = item.width || 960; image.height = item.height || 720;
  image.src = item.src960 || item.url;
  if (item.src480 && item.src960) {
    image.srcset = item.src480 + ' 480w, ' + item.src960 + ' 960w';
    image.sizes = options.hero ? '(min-width: 900px) 380px, (min-width: 761px) 45vw, calc(100vw - 64px)' : '(max-width: 760px) 50vw, (max-width: 1050px) 33vw, 300px';
  }
  image.addEventListener('error', () => { image.remove(); root.classList.add('missing'); fallback.removeAttribute('aria-hidden'); fallback.lastElementChild.textContent = 'Image unavailable · dish details still available'; }, { once: true });
  root.append(image); return root;
}
function updateSavedControls() {
  document.querySelectorAll('[data-save]').forEach(node => {
    const active = S.saved.has(node.dataset.save), [kind, id] = node.dataset.save.split(':');
    const name = (kind === 'dish' ? dish(id)?.name : placeAccessibleName(place(id))) || id;
    node.setAttribute('aria-pressed', String(active)); node.setAttribute('aria-label', (active ? 'Remove from saved: ' : 'Save: ') + name);
    const word = node.querySelector('.save-word'); if (word) word.textContent = active ? 'Saved' : 'Save';
  });
  const count = [...S.saved].filter(key => key.startsWith('dish:') ? dish(key.slice(5)) : eligiblePlace(place(key.slice(6)) || {})).length;
  $('saved-count').hidden = !count; $('saved-count').textContent = String(count);
}
function saveButton(kind, id, labelled = false) {
  const key = kind + ':' + id;
  const node = button('', labelled ? 'secondary save-label' : 'save', () => {
    const removing = S.saved.has(key);
    if (removing) S.saved.delete(key); else S.saved.add(key);
    const persisted = store('taste-saved', JSON.stringify([...S.saved]));
    updateSavedControls();
    announce(persisted ? (removing ? 'Removed from your shortlist.' : 'Added to your shortlist.') : 'Saved for this session. This browser is not allowing local storage.');
    if (S.view === 'saved') {
      const focusInView = $('saved').contains(document.activeElement);
      renderSaved();
      if (focusInView) ($('saved').querySelector('[data-save]') || $('saved').querySelector('h1'))?.focus();
    }
  });
  node.dataset.save = key;
  node.append(icon('heart'));
  if (labelled) node.append(el('span', 'save-word', S.saved.has(key) ? 'Saved' : 'Save'));
  node.setAttribute('aria-pressed', String(S.saved.has(key)));
  node.setAttribute('aria-label', (S.saved.has(key) ? 'Remove from saved: ' : 'Save: ') + ((kind === 'dish' ? dish(id)?.name : placeAccessibleName(place(id))) || id));
  return node;
}
function card(row, layout, index) {
  const root = el('article', 'card'), open = button('', 'card-open', () => openDetail('dish', row.id));
  open.setAttribute('aria-label', 'Explore ' + row.name);
  open.dataset.openKind = 'dish'; open.dataset.openId = row.id;
  open.append(photo(row, { eager: index < 4 }));
  const copy = el('div', 'card-copy'), name = el('h3', '', row.name);
  if (row.region !== 'other') name.lang = 'vi';
  copy.append(name, el('p', 'muted', row.englishName), el('p', 'cue', mealLabel(row)));
  const count = dishPlaces(row.id).length;
  const places = el('p', 'place-count', count ? count + (count === 1 ? ' place to try' : ' places to try') : 'Get to know the dish');
  if (count) places.prepend(icon('pin'));
  copy.append(places);
  if (layout === 'list' && row.tip) copy.append(el('p', 'muted list-tip', row.tip));
  open.append(copy); root.append(open, saveButton('dish', row.id)); return root;
}
function empty(message, action, label = 'Clear filters') {
  const root = el('div', 'empty'); root.append(el('h2', '', 'Nothing here just yet.'), el('p', '', message));
  if (action) root.append(button(label, 'secondary', action)); return root;
}
function grid(rows, layout) {
  const root = el('div', 'cards' + (layout === 'list' ? ' list' : ''));
  rows.forEach((row, index) => root.append(card(row, layout, index)));
  return root;
}
const categories = [['All', 'All food'], ['local', 'Local essentials'], ['breakfast', 'Breakfast'], ['dinner', 'Dinner'], ['snack', 'Small bites'], ['sweet', 'Something sweet'], ['coffee', 'All drinks'], ['drinks', 'Everyday drinks'], ['asian', 'Beyond Vietnamese']];
function inCat(row) {
  switch (S.category) {
    case 'local': return row.region === 'central-vietnam';
    case 'breakfast': return row.mealTimes.includes('breakfast');
    case 'dinner': return row.mealTimes.includes('dinner');
    case 'snack': return row.mealTimes.includes('snack') && !['drink', 'dessert'].includes(row.type);
    case 'sweet': return row.type === 'dessert';
    case 'coffee': return row.type === 'drink';
    case 'drinks': return row.type === 'drink' && row.drinkKind === 'everyday';
    case 'asian': return row.region === 'other';
    default: return true;
  }
}
function searchField(label, placeholder, value, action) {
  const root = el('div', 'search-field'), input = el('input');
  input.id = input.name = norm(label).replace(/[^a-z0-9]+/g, '-');
  input.type = 'search'; input.placeholder = placeholder; input.value = value; input.setAttribute('aria-label', label); input.autocomplete = 'off';
  const clear = button('', 'clear-search', () => { input.value = ''; clear.hidden = true; action(''); input.focus(); });
  clear.setAttribute('aria-label', 'Clear ' + label.toLowerCase()); clear.append(icon('close')); clear.hidden = !value;
  input.addEventListener('input', () => { clear.hidden = !input.value; action(input.value); });
  root.append(icon('search'), input, clear); return root;
}
function resetDiscover() { S.category = 'All'; S.discoverQuery = ''; S.dishSort = 'recommended'; renderDiscover(); $('discover').querySelector('input')?.focus(); }
function chooser() {
  const root = el('details', 'chooser'), summary = el('summary');
  // A short visible label stays on phones; the full name is the accessible name throughout.
  summary.setAttribute('aria-label', 'Help me choose');
  summary.append(icon('compass'), el('span', 'chooser-long', 'Help me choose'), el('span', 'chooser-short', 'Choose'));
  const options = el('div', 'chooser-options');
  [['local', 'A local classic', 'leaf'], ['breakfast', 'Breakfast inspiration', 'sun'], ['dinner', 'Dinner ideas', 'utensils'], ['coffee', 'A coffee break', 'coffee'], ['drinks', 'Something refreshing', 'drop']].forEach(([key, label, glyph]) => {
    options.append(withIcon(button(label, '', () => { S.category = key; S.discoverQuery = ''; renderDiscover(); $('discover-title')?.focus(); }), glyph));
  });
  if (S.places.some(row => row.kind === 'drinks')) {
    options.append(withIcon(button('Evening drinks', '', () => {
      root.open = false;
      S.venueKind = 'drinks'; S.query = ''; S.area = ''; S.meal = ''; S.collection = ''; S.sort = 'recommended';
      setView('library'); $('library').querySelector('h1')?.focus();
    }), 'clock'));
  }
  options.append(withIcon(button(hotel ? 'Somewhere near my hotel' : 'Set my hotel', '', () => {
    root.open = false;
    if (!hotel) openHotel();
    else { S.sort = 'distance'; S.area = ''; S.query = ''; S.meal = ''; S.collection = ''; S.venueKind = ''; setView('library'); }
  }), 'bed'));
  root.append(summary, options); return root;
}
function renderDiscover() {
  const root = $('discover');
  root.replaceChildren(heading('Find your next good meal.', 'Local dishes, places to try, and a map to make sense of it all.'));
  const tools = el('div', 'discover-tools');
  tools.append(searchField('Search dishes', 'What sounds good? Try noodles or bánh mì', S.discoverQuery, value => { S.discoverQuery = value; discoverResults(); }), chooser());
  root.append(tools, chips(categories, S.category, value => { S.category = value; renderDiscover(); }));
  const results = el('div'); results.id = 'discover-results'; root.append(results, footer()); discoverResults();
}
function discoverResults() {
  const root = $('discover-results'); if (!root) return;
  const rows = GuideCore.sortDishes(S.dishes.filter(row => inCat(row) && matches(S.discoverQuery, row)), S.dishSort);
  const head = el('div', 'section-head'), title = el('h2', '', S.discoverQuery ? 'Your matches' : S.category === 'All' ? 'Something for every appetite' : categories.find(row => row[0] === S.category)?.[1]);
  title.id = 'discover-title'; title.tabIndex = -1; title.append(el('span', 'result-count', rows.length + (rows.length === 1 ? ' dish' : ' dishes')));
  const switches = el('div', 'switches'); switches.setAttribute('aria-label', 'Dish layout');
  ['grid', 'list'].forEach(layout => {
    const node = withIcon(button(layout === 'grid' ? 'Grid' : 'List', 'switch', () => { S.layout = layout; store('taste-layout', layout); discoverResults(); $('discover-results').querySelector('.switch[aria-pressed="true"]')?.focus({ preventScroll: true }); }), layout);
    node.setAttribute('aria-label', layout === 'grid' ? 'Grid view' : 'List view'); node.setAttribute('aria-pressed', String(S.layout === layout)); switches.append(node);
  });
  const headTools = el('div', 'head-tools');
  headTools.append(sortField('Sort dishes', [['recommended', 'Guide order'], ['name', 'A–Z']], S.dishSort, value => { S.dishSort = value; discoverResults(); $('dishes-sort')?.focus({ preventScroll: true }); }, 'dishes-sort'), switches);
  head.append(title, headTools); root.replaceChildren(head);
  if (rows.length) root.append(grid(rows, S.layout));
  else root.append(empty('Try another dish, a simpler search, or a different category.', resetDiscover));
}
function directions(row) {
  const params = new URLSearchParams({ api: '1', destination: row.name + ', ' + row.address });
  if (row.googlePlaceId) params.set('destination_place_id', row.googlePlaceId);
  return 'https://www.google.com/maps/dir/?' + params.toString();
}
function recommendationBadge(row) {
  const root = el('div', 'badges');
  root.append(el('span', 'badge' + (row.recommendationType === 'personal' ? ' personal' : ''), row.recommendationType === 'personal' ? (row.ownerFavourite ? 'A personal favourite' : 'Personal pick') : 'Researched suggestion'));
  return root;
}
// A branch's own price for one dish, from the dish–place association (the venue's
// general price is a different claim). A note that already states the check date
// remains the single place that date appears.
function associationPrice(join, note = '') {
  const label = join?.priceVnd && GuideCore.priceLabel(join);
  if (!label) return '';
  const date = join.verifiedAt ? formatDate(join.verifiedAt) : '';
  return label + ' · ' + join.priceVnd.unit + (date && !note.includes(date) ? ' · checked ' + date : '');
}
function placeRow(row, action, options = {}) {
  const root = el('article', 'place-row'), open = button('', 'place-open', action);
  open.setAttribute('aria-label', 'Explore ' + placeAccessibleName(row));
  open.dataset.openKind = 'place'; open.dataset.openId = row.id;
  // Place cards remain text-only until authentic, rights-cleared branch media is available.
  const info = el('div', 'place-info'), line = el('div', 'place-line'), area = el('span', 'muted place-area', labels[row.area] || row.area);
  // Branches, and address-only places in a dish's list, are identified by their address, on the area line where it fits.
  if (row.brandGroup || (options.compact && !mapPosition(row))) area.append(' · ', el('span', 'branch-address', row.address));
  // Provenance is a small label on the same line as the area, so the card gains no row for it.
  line.append(recommendationBadge(row).firstElementChild, area);
  info.append(line, el('strong', '', row.name), el('p', 'muted description', options.orderNote || row.description));
  if (options.compact) root.classList.add('dish-place-row');
  if (row.brandGroup) root.classList.add('branch-row');
  if (row.kind === 'drinks') info.insertBefore(el('span', 'venue-kind-label', 'Drinks'), info.lastElementChild);
  const meta = el('div', 'place-meta'), price = GuideCore.priceLabel(row), dishPrice = associationPrice(options.join, options.orderNote);
  if (dishPrice) meta.append(el('span', 'price-estimate', dishPrice));
  else if (price) meta.append(el('span', 'price-estimate', price + (options.compact && row.priceEstimateVnd ? ' · ' + row.priceEstimateVnd.unit + ' · owner estimate' : row.priceVnd && !row.priceEstimateVnd ? ' · ' + row.priceVnd.unit : '')));
  const distance = hotelDistanceLabel(row); if (distance) meta.append(el('span', 'hotel-distance', distance));
  if (meta.childNodes.length) info.append(meta);
  open.append(info);
  const actions = el('div', 'place-actions');
  const go = link('Directions', directions(row), 'secondary');
  if (row.brandGroup) go.setAttribute('aria-label', 'Directions to ' + placeAccessibleName(row));
  actions.append(go);
  if (mapPosition(row) && currentRoute?.pin !== row.id) {
    // Leaves the dish for the whole-city map; a dish's own map is the List / Map switch above.
    const mapAction = withIcon(button('City map', 'secondary', () => showPlaceOnMap(row.id)), 'pin');
    mapAction.setAttribute('aria-label', 'Show ' + placeAccessibleName(row) + ' on the city map');
    actions.append(mapAction);
  }
  // Save sits in the upper-right corner, out of the action row, so it adds no line to the card.
  root.append(open, actions, saveButton('place', row.id)); return root;
}

// One compact Sort control for Discover, Places and dish recommendations (the map
// shares the option helpers in hotel.js).
function sortField(label, options, value, action, id) {
  const root = el('label', 'sort-field'), select = el('select');
  select.id = select.name = id; select.setAttribute('aria-label', label);
  options.forEach(([key, name]) => select.add(new Option(name, key)));
  select.value = value; select.addEventListener('change', () => action(select.value));
  root.append(el('span', 'sort-label', 'Sort'), select); return root;
}
function groupCountLabel(groups, count) {
  return groups.length === count ? count + (count === 1 ? ' place' : ' places') :
    groups.length + (groups.length === 1 ? ' recommendation' : ' recommendations') + ' · ' + count + ' locations';
}
function placeGroup(group, scope, renderRow) {
  if (group.rows.length === 1) return renderRow(group.rows[0], false);
  const root = el('details', 'place-group');
  root.dataset.groupKey = scope + ':' + group.key;
  root.open = S.expandedGroups.has(root.dataset.groupKey);
  const summary = el('summary', 'place-group-summary'), copy = el('span', 'place-group-copy');
  copy.append(el('strong', '', group.name), el('span', 'muted', group.rows.length + ' locations'));
  if (hotel) {
    const nearest = GuideCore.closestMapped(group.rows, hotelDistance);
    if (nearest) copy.append(el('span', 'hotel-distance', 'Closest mapped branch: ' + nearest.name + ' · ' + (labels[nearest.area] || nearest.area) + ' · ' + hotelDistanceLabel(nearest)));
  }
  summary.append(copy, el('span', 'group-toggle-label', 'Branches'));
  const list = el('div', 'place-group-branches');
  group.rows.forEach(row => list.append(renderRow(row, true)));
  root.append(summary, list);
  root.addEventListener('toggle', () => {
    if (!root.isConnected) return;
    if (root.open) S.expandedGroups.add(root.dataset.groupKey);
    else S.expandedGroups.delete(root.dataset.groupKey);
  });
  return root;
}
function revealBranchControl(host, id) {
  const target = [...host.querySelectorAll('[data-open-kind="place"][data-open-id]')]
    .find(node => node.dataset.openId === id && !node.closest('[hidden]'));
  if (!target) return false;
  const group = target.closest('.place-group');
  if (group) {
    group.open = true;
    S.expandedGroups.add(group.dataset.groupKey);
  }
  if (!focusVisible(target)) return false;
  target.scrollIntoView({block:'nearest',behavior:'instant'});
  return true;
}

function hotelContext() {
  const root = el('div', 'hotel-context'), copy = el('div', 'hotel-context-copy');
  root.append(icon('bed'));
  copy.append(el('strong', '', hotel ? hotel.name : 'Compare with your hotel'), el('p', '', hotel ? 'Your base for exploring · saved in this browser' : 'Mark it to see straight-line distances.'));
  root.append(copy, button(hotel ? 'Edit hotel' : 'Set my hotel', 'text-button', openHotel)); return root;
}
function selectField(label, options, value, action) {
  const root = el('label', 'filter-label', label), input = el('select');
  input.id = input.name = 'places-filter-' + norm(label).replace(/[^a-z0-9]+/g, '-');
  options.forEach(([key, name]) => input.add(new Option(name, key)));
  input.value = value; input.addEventListener('change', () => action(input.value)); root.append(input); return root;
}
function clearPlaceFilters() { S.query = ''; S.area = ''; S.meal = ''; S.collection = ''; S.venueKind = ''; S.sort = 'recommended'; renderLibrary(); $('library').querySelector('input')?.focus(); }
function renderLibrary() {
  const root = $('library');
  root.replaceChildren(heading('Places worth finding.', countPlaces() + ' places, from street-side breakfasts to ' + (S.places.some(p => p.kind === 'drinks') ? 'evening drinks.' : 'dinner with friends.')), hotelContext());
  const tools = el('div', 'place-toolbar');
  tools.append(searchField('Search places', 'Place, dish or neighbourhood', S.query, value => { S.query = value; libraryResults(); }));
  root.append(tools);
  const areas = Object.entries(labels).filter(([key]) => S.places.some(row => eligiblePlace(row) && row.area === key));
  const filters = el('div', 'place-filters');
  filters.append(selectField('Neighbourhood', [['', 'All areas'], ...areas], S.area, value => { S.area = value; libraryResults(); }),
    selectField('Good for', [['', 'Any occasion'], ...Object.entries(mealNames).filter(([key]) => key !== 'late-night' || S.places.some(row => row.mealTimes?.includes(key)))], S.meal, value => { S.meal = value; libraryResults(); }),
    selectField('Recommendation', [['', 'All picks'], ['personal', 'Personal picks'], ['researched', 'Researched suggestions']], S.collection, value => { S.collection = value; libraryResults(); }));
  const kinds = GuideCore.venueKindOptions(S.places);
  if (kinds.length) filters.append(selectField('Venue type', kinds, S.venueKind, value => { S.venueKind = value; libraryResults(); }));
  const reset = button('Reset', 'text-button', clearPlaceFilters); reset.id = 'places-reset'; filters.append(reset);
  const results = el('div'); results.id = 'library-results'; root.append(filters, results, footer()); libraryResults();
}
const placeFiltersActive = () => !!(S.query || S.area || S.meal || S.collection || S.venueKind || S.sort !== 'recommended');
function libraryResults() {
  const root = $('library-results'); if (!root) return;
  // Reset is shown only when it would change something.
  const reset = $('places-reset'); if (reset) reset.hidden = !placeFiltersActive();
  const mode = placeSortMode(S.sort);
  const rows = S.places.filter(row => eligiblePlace(row) && (!S.area || row.area === S.area) && (!S.meal || (row.mealTimes || []).includes(S.meal)) && (!S.collection || row.recommendationType === S.collection) && (!S.venueKind || row.kind === S.venueKind) && matches(S.query, row));
  // Filter eligible physical branches first, then sort, then group brands.
  const groups = GuideCore.sortPlaceGroups(rows, mode, hotelDistance);
  const head = el('div', 'section-head'), title = el('h2', '', mode === 'distance' ? 'Around your base' : S.collection === 'personal' ? 'Personal picks' : S.venueKind === 'drinks' ? 'A drink worth finding' : 'Find your place');
  title.append(el('span', 'result-count', groupCountLabel(groups, rows.length)));
  head.append(title, sortField('Sort places', placeSortOptions(), mode, value => { S.sort = value; libraryResults(); $('places-sort')?.focus({ preventScroll: true }); }, 'places-sort')); root.replaceChildren(head);
  if (mode === 'distance') root.append(el('p', 'selection-note', 'Distances are straight-line estimates, not walking routes. Places without a map pin appear last.'));
  if (!rows.length) root.append(empty('Try a different neighbourhood, meal or search. There may be a good option just outside these filters.', clearPlaceFilters));
  else {
    const list = el('div', 'place-results');
    groups.forEach(group => list.append(placeGroup(group, 'library', (row, branch) => placeRow(row, () => openDetail('place', row.id), {branch, compact:branch}))));
    root.append(list);
  }
}
async function copyText(text, success, host) {
  try {
    if (!navigator.clipboard?.writeText) throw Error('Clipboard unavailable');
    await navigator.clipboard.writeText(text); announce(success);
  } catch {
    const old = host.querySelector('.copy-fallback'); if (old) old.remove();
    const area = el('textarea', 'copy-fallback'); area.value = text; area.readOnly = true; area.setAttribute('aria-label', 'Text to copy');
    host.append(area); area.focus(); area.select(); announce('Select and copy the text shown.');
  }
}
function renderSaved() {
  const root = $('saved'); root.replaceChildren(heading('Keep the good ones.', 'Your shortlist for the next breakfast, coffee break or evening out.'));
  const dishes = S.dishes.filter(row => S.saved.has('dish:' + row.id)), places = S.places.filter(row => eligiblePlace(row) && S.saved.has('place:' + row.id));
  if (!dishes.length && !places.length) {
    const blank = empty('Tap the heart on a dish or place to keep it here. No account needed.', () => setView('discover'), 'Find something good');
    blank.querySelector('h2').textContent = 'A few favourites, all in one place.'; root.append(blank, footer()); return;
  }
  const tools = el('div', 'saved-toolbar');
  tools.append(el('p', '', 'Saved in this browser. Your hotel is never included in a copied shortlist.'), withIcon(button('Copy shortlist', 'secondary', () => {
    const lines = ['Taste Da Nang — my shortlist'];
    if (dishes.length) lines.push('', 'Dishes', ...dishes.map(row => row.name + ' — ' + row.englishName));
    if (places.length) lines.push('', 'Places', ...places.map(row => row.name + '\n' + row.address + '\n' + directions(row)));
    copyText(lines.join('\n'), 'Shortlist copied.', root);
  }), 'copy')); root.append(tools);
  if (dishes.length) root.append(el('h2', 'saved-head', 'On the menu'), grid(dishes, 'grid'));
  if (places.length) { const list = el('div', 'place-results'); places.forEach(row => list.append(placeRow(row, () => openDetail('place', row.id)))); root.append(el('h2', 'saved-head', 'Places to go'), list); }
  root.append(footer());
}
function section(title, content) { const root = el('section', 'detail-section'); root.append(el('h3', '', title), content); return root; }
function fact(text, glyph) { const node = el('span', 'fact', text); if (glyph) node.prepend(icon(glyph)); return node; }
function sourceName(url) {
  try {
    const host = new URL(url).hostname;
    if (host.includes('michelin')) return 'MICHELIN Guide';
    if (host.includes('foodtourdanang') || host.includes('danangfantasticity')) return 'Da Nang tourism';
    if (host.includes('google') || host.includes('goo.gl')) return 'Map listing';
    return host.replace(/^www\./, '');
  } catch { return 'Source'; }
}
function notesDisclosure() {
  const root = el('details', 'disclosure sources-notes'), summary = el('summary', '');
  summary.append(icon('info'), el('span', '', 'Sources and notes'));
  root.append(summary); return root;
}
function appendReferences(root, sources) {
  const links = el('div', 'source-links'), seen = new Set();
  (sources || []).forEach(source => {
    if (!GuideCore.safeUrl(source.url) || seen.has(source.url)) return;
    seen.add(source.url);
    const reference = link(source.label || sourceName(source.url), source.url);
    reference.title = source.url; links.append(reference);
  });
  if (links.childNodes.length) root.append(el('p', 'notes-reference-label', 'References'), links);
}
function sourcesDisclosure(row) {
  const root = notesDisclosure();
  root.append(el('p', '', row.recommendationType === 'personal' ? 'A personal recommendation from the guide owner. Details supplied by the owner are distinguished from independently researched listings.' : 'A researched suggestion, checked against the linked public sources. This is not a personal visit or a claim of live availability.'));
  root.append(el('p', '', 'Details checked ' + formatDate(row.verifiedAt) + '. Check current hours and menu before a special trip.'));
  if (mapPosition(row)) {
    root.append(el('p', '', 'Map position: ' + (row.coordinateSource?.note || 'Sourced location') + (row.coordinateSource?.checkedAt ? ' Checked ' + formatDate(row.coordinateSource.checkedAt) + '.' : '.') + ' Use directions to check the entrance.'));
  } else root.append(el('p', '', 'The address is listed, but an exact map pin is still being checked. Directions use the place name and address.'));
  if (row.mealTimesBasis) root.append(el('p', '', row.mealTimesBasis));
  // Branch menus checked for a dish, and the evidence behind this place's own map pin, stay followable here.
  const dishSources = S.joins.filter(join => join.placeId === row.id).flatMap(join => join.sources || []);
  const pinSource = mapPosition(row) && row.coordinateSource?.url ? [{ url: row.coordinateSource.url, label: 'Map position · ' + sourceName(row.coordinateSource.url) }] : [];
  appendReferences(root, [...(row.sources || []), ...pinSource, ...dishSources]); return root;
}
function updateDetailNavigation() {
  const back = $('detail-back'), collapse = $('collapse');
  back.hidden = !detailTrail.length; back.textContent = 'Back';
  const previous = detailTrail.at(-1);
  const previousItem = previous && (previous.kind === 'dish' ? dish(previous.id) : place(previous.id));
  if (previousItem) back.setAttribute('aria-description', 'Return to ' + previousItem.name + '.');
  else back.removeAttribute('aria-description');
  collapse.hidden = !currentRoute?.pin; collapse.textContent = 'Map preview';
  collapse.setAttribute('aria-description', 'Collapse the details to the selected place preview.');
}
// A small, labelled disclosure on the image keeps provenance visible without
// repeating the full credit in the scrolling content or changing the photo.
function dismissImageCredit(restoreFocus = false) {
  const control = $('detail-body').querySelector('.image-credit-button[aria-expanded="true"]');
  if (!control) return false;
  control.setAttribute('aria-expanded', 'false');
  const popup = $('hero-image-credit');
  if (popup) popup.hidden = true;
  if (restoreFocus) control.focus({ preventScroll: true });
  return true;
}
function imageCredit(representative, item, kind) {
  const caption = el('figcaption', 'image-credit');
  const generated = item.kind === 'generated';
  const label = generated ? 'AI illustration' : 'Image credit';
  const control = button('', 'image-credit-button', () => {
    if (control.getAttribute('aria-expanded') === 'true') { dismissImageCredit(); return; }
    control.setAttribute('aria-expanded', 'true'); popup.hidden = false;
    // Safari does not always focus buttons on pointer activation. Establish
    // the disclosure's focus owner explicitly, including in a reused dialog.
    control.focus({ preventScroll: true });
  });
  control.setAttribute('aria-label', 'Image credit' + (generated ? ': AI dish illustration' : ''));
  control.setAttribute('aria-expanded', 'false');
  control.setAttribute('aria-controls', 'hero-image-credit');
  const mark = el('span', 'image-credit-mark'); mark.append(icon('info'), el('span', '', label)); control.append(mark);
  const popup = el('div', 'image-credit-popup'); popup.id = 'hero-image-credit'; popup.hidden = true;
  popup.setAttribute('role', 'region'); popup.setAttribute('aria-label', 'Image credit details'); popup.tabIndex = 0;
  popup.append(el('strong', '', generated ? 'Representative AI dish illustration' : 'Representative dish photograph'));
  popup.append(el('p', '', kind === 'place' ? 'This depicts ' + representative.name + ', not a photo of this restaurant or its actual serving.' : 'This depicts the dish, not a meal from a particular restaurant.'));
  if (item.creator) popup.append(el('p', 'image-credit-byline', item.creator));
  if (!generated) {
    const refs = el('div', 'source-links');
    if (GuideCore.safeUrl(item.source)) refs.append(link('Original image', item.source));
    if (GuideCore.safeUrl(item.licenseUrl)) refs.append(link(item.license || 'Image licence', item.licenseUrl));
    if (refs.childNodes.length) popup.append(refs);
  }
  caption.append(control, popup); return caption;
}
// Representative food imagery belongs to dish guides, not venue heroes.
function detailHero(intro, representative, kind) {
  const hero = el('div', 'detail-hero detail-hero--' + kind);
  hero.append(intro);
  const item = kind === 'dish' && representative && S.photos[representative.id];
  if (!item?.url && !item?.src960) {
    hero.classList.add('detail-hero--text-only');
    return hero;
  }
  const figure = el('figure', 'detail-hero-media');
  const image = photo(representative, { eager: true, hero: true });
  const caption = imageCredit(representative, item, kind);
  image.querySelector('img')?.addEventListener('error', () => { caption.hidden = true; }, { once: true });
  figure.append(image, caption);
  hero.append(figure);
  return hero;
}


function guidanceSources(row, guide) {
  const root = notesDisclosure();
  root.append(el('p', '', 'General culinary and menu guidance, not a verified menu for any particular place. Recipes, cuts and available toppings vary. Confirm ingredients with the restaurant.'));
  appendReferences(root, [...(guide.sources || []), ...(row.sources || [])]); return root;
}
function copyableTerm(vi, en, explanation) {
  const item = el('div', 'menu-term'), copy = el('div', 'menu-term-copy'), name = el('strong', '', vi);
  name.lang = 'vi'; copy.append(name, el('p', 'menu-translation', en));
  if (explanation) copy.append(el('p', 'muted', explanation));
  const control = withIcon(button('', 'icon-button', () => copyText(vi, 'Vietnamese text copied.', item)), 'copy');
  control.setAttribute('aria-label', 'Copy ' + vi); item.append(copy, control); return item;
}
// Native disclosures keep long, editorially grouped menus compact without nested tabs.
function menuDisclosure(title, count, noun, list, extraClass = '') {
  const details = el('details', 'menu-group' + (extraClass ? ' ' + extraClass : ''));
  const summary = el('summary', '');
  summary.append(el('span', 'menu-group-title', title), el('span', 'menu-group-count', count + ' ' + noun));
  details.append(summary, list);
  return details;
}
function menuPanel(row, guide) {
  const root = el('div', 'menu-guide'), menu = guide.menu;
  root.append(el('p', 'selection-note', menu.intro || 'Look for these words when ordering. Not every place offers every option; the special and mixed bowls vary.'));
  if (menu.options?.length) {
    const list = el('div', 'menu-terms');
    const make = option => {
      const ts = option.termIds.map(id => S.guides.terms[id]).filter(Boolean);
      return copyableTerm(option.label, ts.map(t => t.en).join(' + '), option.note || ts.map(t => t.note).filter(Boolean).join(' '));
    };
    const groups = new Map();
    if (menu.options.every(option => typeof option.group === 'string' && option.group.trim())) {
      menu.options.forEach(option => {
        if (!groups.has(option.group)) groups.set(option.group, []);
        groups.get(option.group).push(option);
      });
    }
    if (groups.size > 1) {
      const stack = el('div', 'menu-group-stack');
      for (const [title, options] of groups) {
        const items = el('div', 'menu-terms');
        options.forEach(option => items.append(make(option)));
        stack.append(menuDisclosure(title, options.length, options.length === 1 ? 'choice' : 'choices', items, 'menu-option-group'));
      }
      root.append(section('Choose your style', stack));
    } else {
      menu.options.slice(0, 5).forEach(option => list.append(make(option)));
      root.append(section('Common menu options', list));
      if (menu.options.length > 5) {
        const more = el('details', 'menu-more');
        more.append(el('summary', '', 'More menu options (' + (menu.options.length - 5) + ')'));
        const rest = el('div', 'menu-terms');
        menu.options.slice(5).forEach(option => rest.append(make(option))); more.append(rest); root.append(more);
      }
    }
  }
  if (menu.vocabulary?.length) {
    const list = el('div', 'menu-terms');
    menu.vocabulary.forEach(id => { const t = S.guides.terms[id]; if (t) list.append(copyableTerm(t.vi, t.en, t.note)); });
    if (list.childNodes.length) {
      if (list.childNodes.length > 6) root.append(menuDisclosure('Useful menu words', list.childNodes.length, 'words', list, 'menu-reference-group'));
      else root.append(section('Useful menu words', list));
    }
  }
  if (menu.phrases?.length) {
    const list = el('div', 'menu-terms');
    menu.phrases.forEach(p => list.append(copyableTerm(p.vi, p.en)));
    if (menu.phrases.length > 3) root.append(menuDisclosure('Show or say this', menu.phrases.length, 'phrases', list, 'menu-reference-group'));
    else root.append(section('Show or say this', list));
  }
  if (guide.ingredientNote) {
    const note = el('aside', 'practical-note'); note.append(el('h3', '', 'Ingredient note'), el('p', '', guide.ingredientNote)); root.append(note);
  }
  return root;
}
function howToPanel(guide) {
  const root = el('div', 'how-to-guide');
  root.append(el('p', 'selection-note', 'A typical way to enjoy it. Follow the serving style at your restaurant.'));
  const steps = el('ol', 'how-to-steps');
  guide.howTo.forEach(step => steps.append(el('li', '', step)));
  root.append(section('How to eat it', steps));
  if (guide.ingredientNote) {
    const note = el('aside', 'practical-note'); note.append(el('h3', '', 'Good to know'), el('p', '', guide.ingredientNote)); root.append(note);
  }
  return root;
}
function dishDiscoverPanel(row, guide) {
  const root = el('div', 'dish-overview');
  if (guide.facts && Object.keys(guide.facts).length) {
    const facts = el('dl', 'dish-expect');
    Object.entries(guide.facts).forEach(([label, value]) => {
      const item = el('div', 'dish-expect-item'); item.append(el('dt', '', label), el('dd', '', value)); facts.append(item);
    });
    root.append(section('What to expect', facts));
  }
  if (guide.discoveryNote) root.append(section('A little local knowledge', el('p', '', guide.discoveryNote)));
  if (row.tip && !guide.howTo?.length && row.tip !== guide.discoveryNote) root.append(section('Good to know', el('p', '', row.tip)));
  if (guide.ingredientNote) {
    const note = el('aside', 'practical-note'); note.append(el('h3', '', 'Ingredient note'), el('p', '', guide.ingredientNote)); root.append(note);
  }
  const order = el('div', 'order-phrase'), phrase = el('span', '', row.name); phrase.lang = row.region === 'other' ? 'en' : 'vi';
  order.append(phrase, withIcon(button('Copy name', 'secondary', () => copyText(row.name, 'Dish name copied.', order)), 'copy'));
  root.append(section('Show or say the name', order));
  return root;
}
function dishPlacesPanel(row, associations, fromMap, guide = {}) {
  const root = el('div', 'dish-places-panel'), places = el('div', 'detail-places'); places.id = 'where-to-try';
  const title = el('h3', 'visually-hidden', 'Where to try ' + row.name); root.append(title);
  if (!associations.length) {
    const pending = el('div', 'dish-places-pending');
    // Everyday street food and drinks need no venue: curated local-finding advice replaces the pending state.
    if (guide.whereNote) pending.append(icon('pin'), el('strong', '', 'Look for it locally'), el('p', 'muted', guide.whereNote));
    else pending.append(icon('pin'), el('strong', '', 'Recommendations coming soon'), el('p', 'muted', 'We’re still choosing a place to recommend for this dish. Save it for your next food adventure, or show its Vietnamese name when ordering.'));
    root.append(pending);
    return root;
  }
  const summary = el('p', 'selection-note');
  root.append(summary);
  const state = ownsHistory(currentRoute) && currentRoute?.kind === 'dish' && currentRoute.id === row.id ? history.state : {};
  let order = placeSortMode(state?.dishPlaceOrder);
  let limit = Number.isInteger(state?.dishPlaceLimit) ? Math.max(6, Math.min(associations.length, state.dishPlaceLimit)) : 6;
  const joins = new Map(associations.map(join => [join.placeId, join]));
  // Offer the embedded map only when at least one place has a confirmed pin.
  const pinned = associations.some(join => mapPosition(place(join.placeId)));
  let mode = pinned && state?.dishPlaceView === 'map' ? 'map' : 'list';
  function remember(patch = {}) {
    if (ownsHistory(currentRoute) && currentRoute.kind === 'dish' && currentRoute.id === row.id)
      history.replaceState({...history.state, dishPlaceOrder:order, dishPlaceLimit:limit, dishPlaceView:mode, ...patch}, '', location.hash);
  }
  // The map shows every eligible physical location in the current sort order, not just the visible page.
  const mapView = !pinned ? null : createDishMapView({
    dish: row, joins,
    rows: () => GuideCore.sortPlaces(associations.map(join => place(join.placeId)), order, hotelDistance),
    selected: state?.dishMapSelected, view: state?.dishMapView,
    remember, open: id => openDetail('place', id, fromMap)
  });
  const render = () => {
    const sorted = associations.map(join => place(join.placeId));
    const groups = GuideCore.sortPlaceGroups(sorted, order, hotelDistance);
    const unpinned = sorted.filter(venue => !mapPosition(venue)).length;
    summary.textContent = groupCountLabel(groups, sorted.length) +
      (!unpinned ? '' : pinned ? ' · ' + unpinned + ' without a map pin yet.' : ' · Map pins pending · Directions use each address.');
    places.replaceChildren();
    groups.slice(0, limit).forEach(group => places.append(placeGroup(group, 'dish:' + row.id,
      (venue, branch) => placeRow(venue, () => openDetail('place', venue.id, fromMap),
        {compact:true, branch, orderNote:joins.get(venue.id).orderNote, join:joins.get(venue.id)}))));
    if (groups.length > limit) places.append(button('Show more ' + (groups.length === sorted.length ? 'places' : 'recommendations') + ' (' + (groups.length - limit) + ')', 'secondary more-dish-places', () => {
      const prior = limit; limit += 6; remember(); render();
      places.children[prior]?.querySelector('summary, .place-open')?.focus();
    }));
    updateSavedControls();
  };
  // A compact List / Map switch beside Sort. The list stays the familiar default.
  const toolbar = el('div', 'dish-places-tools'), switches = el('div', 'switches dish-view-switch');
  switches.setAttribute('role', 'group'); switches.setAttribute('aria-label', 'Show places as');
  const modeButtons = {};
  function setMode(next, fromUser = false) {
    mode = next;
    places.hidden = summary.hidden = mode === 'map';
    Object.entries(modeButtons).forEach(([key, node]) => node.setAttribute('aria-pressed', String(key === mode)));
    mapView.setVisible(mode === 'map');
    if (fromUser) { remember(); modeButtons[mode].focus({ preventScroll: true }); if (mode === 'map') mapView.reveal(); }
  }
  if (mapView) {
    [['list', 'List'], ['map', 'Map']].forEach(([key, text]) => {
      const node = withIcon(button(text, 'switch', () => { if (mode !== key) setMode(key, true); }), key === 'map' ? 'map' : 'list');
      node.setAttribute('aria-label', text + ' view'); node.setAttribute('aria-pressed', String(key === mode)); modeButtons[key] = node; switches.append(node);
    });
    toolbar.append(switches);
  }
  if (associations.length > 1) {
    // The same inline Sort control as Discover and Places, so it aligns with the List / Map switch.
    const sort = sortField('Sort places', placeSortOptions(), order, value => { order = value; limit = 6; remember(); render(); mapView?.refresh(); }, 'dish-place-sort');
    sort.classList.add('dish-place-sort'); toolbar.append(sort);
  }
  if (toolbar.childNodes.length) root.append(toolbar);
  if (associations.length > 1 && hotel) root.append(el('p', 'selection-note', 'Hotel distances are straight-line estimates; unpinned places sort last.'));
  root.append(places); if (mapView) root.append(mapView.root); render();
  // Hidden panels and a closed dialog have no size; the view mounts its map only once visible.
  places.hidden = summary.hidden = mode === 'map'; if (mapView) mapView.root.hidden = mode !== 'map';
  return root;
}
function renderDishTabs(row, guide, associations, body, actions, fromMap) {
  const anchor = el('div', 'dish-tab-anchor'), tabs = el('div', 'dish-tabs');
  tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Dish guide sections');
  // Discover and Where to eat are the standard pair, even while the
  // restaurant selection is being researched. Only the extra tabs are optional.
  const configs = [
    ['discover','Discover',() => dishDiscoverPanel(row, guide)],
    ['places',associations.length ? 'Where to eat (' + associations.length + ')' : 'Where to eat',() => dishPlacesPanel(row, associations, fromMap, guide)]
  ];
  if (guide.menu && (guide.menu.options?.length || guide.menu.vocabulary?.length || guide.menu.phrases?.length)) configs.push(['menu','Menu guide',() => menuPanel(row, guide)]);
  if (guide.howTo?.length) configs.push(['eat','How to eat',() => howToPanel(guide)]);
  // A single section needs no tab navigation (defensive fallback for future
  // detail types that do not offer another section).
  if (configs.length === 1) {
    const standalone = el('div', 'dish-panel'); standalone.append(configs[0][2]()); body.append(standalone, guidanceSources(row, guide));
    actions.append(button('Explore more dishes', 'primary', () => closeDetail()));
    return;
  }
  const keys = configs.map(c => c[0]), buttons = new Map(), panels = new Map(), container = el('div', 'dish-panels');
  let selected = ownsHistory(currentRoute) && keys.includes(history.state?.dishTab) ? history.state.dishTab : 'discover';
  const primary = withIcon(button('', 'primary', () => {
    activate('places', true, true);
  }), 'pin');
  const primaryText = el('span'); primary.append(primaryText);
  function activate(key, focus = false, reveal = false, remember = true) {
    if (!keys.includes(key)) return;
    dismissImageCredit();
    const anchorTop = body.scrollTop + anchor.getBoundingClientRect().top - body.getBoundingClientRect().top;
    selected = key;
    buttons.forEach((node, id) => { node.setAttribute('aria-selected', String(id === key)); node.tabIndex = id === key ? 0 : -1; });
    panels.forEach((node, id) => { node.hidden = id !== key; });
    // On Where to eat the footer gives its room to the places; the Discover tab is the way back to the guide.
    primary.hidden = key === 'places';
    primaryText.textContent = associations.length ? 'Find a place' : 'Where to eat';
    if (remember && ownsHistory(currentRoute)) history.replaceState({ ...history.state, dishTab: key }, '', location.hash);
    // A chosen section always opens with its tab row pinned at the top, so the
    // heading and the first useful content sit above the footer actions.
    if (reveal || body.scrollTop > anchorTop) body.scrollTop = Math.max(0, anchorTop);
    if (focus) buttons.get(key).focus({ preventScroll: true });
  }
  configs.forEach(([key, label, build]) => {
    const tab = button(label, 'dish-tab', () => activate(key, true, true)); tab.id = 'dish-tab-' + key; tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', 'dish-panel-' + key);
    const panel = el('div', 'dish-panel'); panel.id = 'dish-panel-' + key; panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', tab.id); panel.tabIndex = 0;
    panel.append(build()); panels.set(key, panel); buttons.set(key, tab); tabs.append(tab); container.append(panel);
  });
  tabs.addEventListener('keydown', event => {
    const current = [...buttons].find(([, node]) => node === event.target)?.[0];
    if (!current) return;
    const i = keys.indexOf(current), next = event.key === 'ArrowRight' ? keys[(i+1)%keys.length] : event.key === 'ArrowLeft' ? keys[(i+keys.length-1)%keys.length] : event.key === 'Home' ? keys[0] : event.key === 'End' ? keys[keys.length-1] : null;
    if (next) { event.preventDefault(); activate(next, true, true); }
  });
  tabs.style.setProperty('--tab-count', String(keys.length));
  body.append(anchor, tabs, container, guidanceSources(row, guide)); actions.append(primary);
  activate(selected, false, false, false);
}

function renderDetail(kind, id, fromMap = false) {
  const dialog = $('detail'), body = $('detail-body'), actions = $('detail-actions'), row = kind === 'dish' ? dish(id) : place(id);
  if (!row) return;
  disposeDishMap();
  if (!dialog.open) S.detailFocus = document.activeElement;
  S.detailKind = kind; S.detailId = id; S.detailFromMap = fromMap;
  body.replaceChildren(); actions.replaceChildren(); $('detail-save').replaceChildren();
  if (kind === 'dish') $('detail-save').append(saveButton('dish', id));
  updateDetailNavigation();
  const kindLabel = $('detail-kind');
  kindLabel.textContent = kindLabel.dataset.label = kind === 'dish' ? 'The dish guide' : row.kind === 'drinks' ? 'A place for drinks' : 'A place to try';
  kindLabel.classList.remove('is-title'); kindLabel.removeAttribute('lang'); body.onscroll = null;
  const intro = el('div', 'detail-intro'), title = el('h2', '', row.name); title.id = 'detail-title';
  if ((kind === 'dish' && row.region !== 'other') || row.nameLang === 'vi') title.lang = 'vi';
  if (kind === 'dish') {
    intro.append(title, el('p', 'muted detail-subtitle', row.englishName), el('p', 'description', row.description));
    const facts = el('div', 'detail-facts');
    if (row.type && row.type !== 'other') facts.append(fact(row.type.charAt(0).toUpperCase() + row.type.slice(1), 'utensils'));
    if (row.mealTimes?.length) facts.append(fact(mealLabel(row), 'clock'));
    if (row.region === 'central-vietnam') facts.append(fact('A Central Vietnamese favourite', 'leaf'));
    if (facts.children.length) intro.append(facts);
    body.append(detailHero(intro, row, kind));
    // Once the hero name has scrolled away the compact header names the dish instead.
    body.onscroll = () => {
      const away = title.getBoundingClientRect().bottom <= body.getBoundingClientRect().top + 2;
      kindLabel.textContent = away ? row.name : kindLabel.dataset.label;
      kindLabel.classList.toggle('is-title', away);
      if (away && title.lang) kindLabel.lang = title.lang; else kindLabel.removeAttribute('lang');
    };
    const associations = dishPlaces(id), guide = S.guides.dishes[row.id] || {};
    renderDishTabs(row, guide, associations, body, actions, fromMap);
  } else {
    intro.append(recommendationBadge(row), title, el('p', 'muted detail-subtitle', labels[row.area] || row.area), el('p', 'description', row.description));
    const address = el('p', 'detail-address', row.address); address.prepend(icon('pin')); intro.append(address);
    const facts = el('div', 'detail-facts'), price = GuideCore.priceLabel(row), distance = hotelDistanceLabel(row);
    if (row.kind === 'drinks') facts.append(fact('Drinks', 'coffee'));
    if (row.mealTimes?.length) facts.append(fact('Good for: ' + mealLabel(row), 'clock'));
    if (price) facts.append(fact(price + (row.priceVnd && !row.priceEstimateVnd ? ' · ' + row.priceVnd.unit : ''))); if (distance) facts.append(fact(distance, 'bed'));
    if (facts.children.length) intro.append(facts);
    if (row.priceEstimateVnd) intro.append(el('p', 'price-explanation', row.priceEstimateVnd.unit + ' · owner estimate from ' + formatDate(row.priceEstimateVnd.asOf) + ', not a current menu price.'));
    body.append(detailHero(intro, null, kind));
    if (row.orderNote) body.append(section('What to order', el('p', '', row.orderNote)));
    const orders = el('div', 'order-dishes');
    S.joins.filter(join => join.placeId === id).forEach(join => {
      const item = dish(join.dishId); if (!item) return;
      const node = button('', 'order-item', () => openDetail('dish', item.id, fromMap)), copy = el('div', 'order-copy');
      // Explicit links open the illustrated dish guide; no image is used on the venue profile.
      copy.append(el('strong', '', item.name), el('p', '', join.orderNote || item.englishName));
      const price = associationPrice(join, join.orderNote || '');
      if (price) copy.append(el('p', 'price-estimate order-price', price));
      node.append(copy); orders.append(node);
    });
    if (orders.children.length) body.append(section(row.orderNote ? 'Get to know the dishes' : 'What to order', orders));
    if (row.practicalNote) {
      const note = el('aside', 'practical-note'); note.append(el('h3', '', 'Before you go'), el('p', '', row.practicalNote)); body.append(note);
    }
    if (row.openingHours) {
      const hours = el('div', 'reported-hours');
      hours.append(el('p', '', row.openingHours), el('p', 'muted', 'Reported schedule, not live availability. Check current hours before visiting.'));
      body.append(section('Reported opening hours', hours));
    }
    if (row.allergyNote) body.append(section('Ingredient note', el('p', '', row.allergyNote)));
    if (row.delivery?.length) { const delivery = el('div', 'actions'); row.delivery.forEach(item => delivery.append(link('Check ' + item.platform, item.url, 'secondary'))); body.append(section('Delivery', delivery)); }
    body.append(sourcesDisclosure(row));
    actions.append(saveButton('place', id, true));
    if (mapPosition(row) && (!fromMap || currentRoute?.pin !== id)) actions.append(withIcon(button('Show on city map', 'secondary', () => showPlaceOnMap(id)), 'map'));
    actions.append(withIcon(link('Directions', directions(row), 'primary'), 'pin'));
  }
  if (!dialog.open) dialog.showModal(); body.scrollTop = 0; $('close').focus(); updateSavedControls();
}
function renderHeaderHotel() {
  const node = $('hotel-shortcut'); node.replaceChildren(icon('bed'), el('span', 'hotel-shortcut-name', hotel ? hotel.name : 'My hotel'));
  node.dataset.set = String(!!hotel); node.setAttribute('aria-label', hotel ? 'My hotel: ' + hotel.name + '. Edit or find directions.' : 'Set my hotel');
}
let loadTicket = 0;
async function load() {
  const ticket = ++loadTicket, controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  $('loading').hidden = false; $('load-error').hidden = true;
  try {
    const embedded = window.TASTE_PREVIEW_DATA;
    const data = embedded || await Promise.all(['../data/dishes.json', '../data/places.json', '../data/dish-places.json', './photos.json', '../data/dish-guides.json'].map(async (url, index) => {
      try { const response = await fetch(url, { signal: controller.signal, cache: 'no-cache' }); if (!response.ok) throw Error('Data unavailable'); return await response.json(); }
      catch (error) { if (index >= 3) return {}; throw error; }
    }));
    if (ticket !== loadTicket) return;
    if (!Array.isArray(data) || !data.slice(0, 3).every(Array.isArray) || !data[3] || typeof data[3] !== 'object') throw Error('Invalid guide data');
    Object.assign(S, GuideCore.publicCatalogue(...data.slice(0, 5)));
    $('loading').hidden = true; resetMap(); renderHeaderHotel(); updateSavedControls(); startRoutes();
  } catch {
    if (ticket !== loadTicket) return;
    $('loading').hidden = true; $('load-error').hidden = false;
    document.querySelectorAll('.view').forEach(node => { node.hidden = true; });
  } finally { clearTimeout(timeout); }
}

document.querySelectorAll('[data-icon]').forEach(node => node.append(icon(node.dataset.icon)));
$('close').append(icon('close')); $('about-close').append(icon('close'));
$('close').addEventListener('click', () => closeDetail());
$('detail').addEventListener('close', disposeDishMap);
$('collapse').addEventListener('click', () => closeDetail(true));
$('detail-back').addEventListener('click', previousDetail);
// Handle nested Escape at the keyboard event, before the native dialog's
// cancel default action. In WebKit a reused dialog can otherwise close while
// dismissing its image-credit disclosure. Retain cancel for non-key requests.
let imageCreditEscape = false;
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !$('detail').open) return;
  if (!event.repeat) imageCreditEscape = false;
  if (imageCreditEscape || dismissImageCredit(true)) {
    imageCreditEscape = true;
    event.preventDefault();
    event.stopPropagation();
  }
}, true);
document.addEventListener('keyup', event => {
  if (event.key === 'Escape') imageCreditEscape = false;
}, true);
window.addEventListener('blur', () => { imageCreditEscape = false; });
$('detail').addEventListener('cancel', event => {
  event.preventDefault();
  if (!imageCreditEscape && !dismissImageCredit(true)) closeDetail();
});
$('detail').addEventListener('pointerdown', event => {
  if (!event.target.closest('.image-credit-button, .image-credit-popup')) dismissImageCredit();
});
$('about-close').addEventListener('click', closeAbout);
$('about').addEventListener('cancel', event => { event.preventDefault(); closeAbout(); });
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || event.defaultPrevented || hotelPlacement || document.querySelector('dialog[open]')) return;
  if (routeReady && currentRoute?.pin && !$('compact').hidden) { event.preventDefault(); closePreview(); }
});
$('hotel-shortcut').addEventListener('click', () => { if (routeReady) openHotel(); });
$('retry').addEventListener('click', load);
document.querySelectorAll('.bottom button[data-view]').forEach(node => node.addEventListener('click', () => { if (routeReady) setView(node.dataset.view); }));
document.querySelector('.brand').addEventListener('click', event => { event.preventDefault(); if (routeReady) setView('discover'); });
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); $('main').focus(); $('main').scrollIntoView({ block: 'start', behavior: 'instant' }); });
window.addEventListener('popstate', syncHistory);
window.addEventListener('hashchange', syncHistory);
window.addEventListener('taste:hotel-change', () => {
  renderHeaderHotel();
  if (!hotel && S.sort === 'distance') S.sort = 'recommended';
  if (S.view === 'library') renderLibrary();
  if (S.view === 'saved') renderSaved();
});
window.addEventListener('storage', event => {
  if (event.key === 'taste-saved' || event.key === null) {
    S.saved = new Set(GuideCore.savedKeys(store('taste-saved'))); updateSavedControls();
    if (S.view === 'saved') renderSaved();
  }
});
renderHeaderHotel(); load();
