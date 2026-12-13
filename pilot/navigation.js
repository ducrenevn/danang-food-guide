'use strict';

const views = ['discover', 'map', 'library', 'saved'];
const navigationVersion = 2;
let routeReady = false, pendingPop = false, currentRoute = null;
let detailTrail = [], popTimer = null;
const parseRoute = (hash = location.hash) => GuideCore.parseRoute(hash);
const routeHash = route => GuideCore.routeHash(route);

function validRoute(route = {}) {
  const next = { view: views.includes(route.view) ? route.view : 'discover' };
  if (next.view === 'map' && eligiblePlace(place(route.pin) || {})) next.pin = route.pin;
  if ((route.kind === 'dish' && dish(route.id)) || (route.kind === 'place' && eligiblePlace(place(route.id) || {}))) {
    next.kind = route.kind; next.id = route.id;
  }
  return next;
}
function ownsHistory(route) {
  return history.state?.taste === true && history.state.navigation === navigationVersion
    && history.state.hash === routeHash(route) && location.hash === routeHash(route);
}
function historyTrail() {
  const route = validRoute(parseRoute());
  if (!ownsHistory(route) || !Array.isArray(history.state.trail)) return [];
  const hashes = history.state.trail.slice(-128);
  if (hashes.some(hash => typeof hash !== 'string' || routeHash(validRoute(parseRoute(hash))) !== hash)) return [];
  return hashes.map(parseRoute);
}
function writeRoute(route, trail, replace) {
  const hash = routeHash(route);
  // Only public guide routes enter browser history. A bounded trail retains
  // real visits across Back/Forward and reload without storing hotel data.
  const state = { taste: true, navigation: navigationVersion, hash, trail: trail.slice(-128).map(routeHash) };
  history[replace ? 'replaceState' : 'pushState'](state, '', hash);
}
function previousDetails(route) {
  if (!route.kind) return [];
  const trail = historyTrail(), details = [];
  for (let index = trail.length - 1; index >= 0; index -= 1) {
    const previous = trail[index];
    if (!previous.kind || previous.view !== route.view || previous.pin !== route.pin) break;
    details.unshift(previous);
  }
  return details;
}
function navigate(route, replace = false, options = {}) {
  if (pendingPop) return;
  route = validRoute(route);
  const trail = historyTrail();
  if (routeHash(route) !== location.hash || replace) {
    writeRoute(route, replace ? trail : [...trail, currentRoute || validRoute(parseRoute())], replace);
  }
  applyRoute(route, options);
}
function renderView(view) {
  if (S.view !== view) {
    S.scroll[S.view] = window.scrollY;
    if (S.view === 'map' && typeof cancelHotelEdit === 'function') cancelHotelEdit(false);
    S.view = view;
  }
  document.body.dataset.view = view;
  document.querySelectorAll('.view').forEach(node => { node.hidden = node.id !== view; });
  document.querySelectorAll('.bottom button[data-view]').forEach(node => {
    if (node.dataset.view === view) node.setAttribute('aria-current', 'page');
    else node.removeAttribute('aria-current');
  });
  if (view === 'discover') renderDiscover();
  if (view === 'saved') renderSaved();
  if (view === 'map') showMap();
  if (view === 'library') renderLibrary();
}
function focusVisible(node) {
  if (!node?.isConnected || node.closest('[hidden]') || !node.getClientRects().length) return false;
  node.focus({ preventScroll: true });
  return document.activeElement === node;
}
function focusView(view) {
  const heading = $(view)?.querySelector('h1');
  if (heading) heading.tabIndex = -1;
  return focusVisible(heading) || focusVisible(document.querySelector('.bottom button[data-view="' + view + '"]'));
}
function focusMapPreview(id) {
  if (currentRoute?.view !== 'map' || currentRoute.pin !== id || $('detail').open) return;
  if (!focusVisible($('compact').querySelector('.compact-text'))) {
    if (typeof focusByPlace !== 'function' || !focusByPlace(id)) focusView('map');
  }
}
function restoreDetailFocus(route, trail) {
  const origin = trail[0] || route;
  if (origin.kind === 'place' && revealBranchControl($(route.view), origin.id)) return;
  const trigger = $(route.view)?.querySelector('[data-open-kind="' + origin.kind + '"][data-open-id="' + origin.id + '"]');
  if (focusVisible(trigger)) {
    trigger.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    return;
  }
  if (!focusVisible(S.detailFocus)) focusView(route.view);
}
function applyRoute(route, options = {}) {
  route = validRoute(route);
  const old = currentRoute, oldDetails = detailTrail;
  currentRoute = route;
  detailTrail = previousDetails(route);
  const dialog = $('detail');
  const changedView = !old || old.view !== route.view;
  // Release the embedded dish map now; the dialog's close event is only a safety net.
  if (dialog.open && (!route.kind || changedView)) { dialog.close(); if (typeof disposeDishMap === 'function') disposeDishMap(); }
  if (changedView) {
    closeCompact(); renderView(route.view);
    window.scrollTo({ top: S.scroll[route.view] || 0, behavior: 'instant' });
  }
  if (route.view === 'map') {
    if (route.pin) {
      const filteredOut = (S.mapArea && place(route.pin)?.area !== S.mapArea) || !mapList().some(p => p.id === route.pin);
      if (filteredOut) { S.mapArea = ''; S.mapQuery = ''; S.mapDish = ''; S.mapKind = ''; refreshFilter(); refreshPlaces(); }
      if (S.selected !== route.pin || $('compact').hidden) renderPin(route.pin);
    } else if (S.selected) closeCompact();
  } else if (S.selected) closeCompact();
  if (route.kind) {
    if (!dialog.open || !old || routeHash(old) !== routeHash(route)) {
      renderDetail(route.kind, route.id, !!route.pin);
      if (old?.kind === 'place' && route.kind === 'dish' && old.view === route.view)
        revealBranchControl($('detail-body'), old.id);
    } else updateDetailNavigation();
    return;
  }
  // Restore only after every overlay has reached its final state. The former
  // dialog opener may belong to a preview that has just been hidden or rebuilt.
  const shouldRestore = old?.kind || (old?.pin && !route.pin) || (changedView && route.pin);
  // Filtering dismisses an excluded selection while the visitor continues
  // typing or choosing a filter. Only explicit dismissal/history restores a
  // place control; a filter update must keep focus on its initiating field.
  if (!shouldRestore || options.restoreFocus === false) return;
  let restored = null;
  const restore = () => {
    if (!currentRoute || routeHash(currentRoute) !== routeHash(route) || $('detail').open) return;
    // The frame-delayed retry must not pull focus back once the visitor has moved on.
    if (restored && document.activeElement !== restored && document.activeElement !== document.body) return;
    if (route.view === 'map') {
      if (hotelPlacement || hotelEditor) return;
      if (route.pin) focusMapPreview(route.pin);
      else if (typeof focusByPlace !== 'function' || !focusByPlace(old?.pin)) focusView('map');
    } else if (old?.view === route.view) restoreDetailFocus(old, oldDetails);
    else focusView(route.view);
  };
  restore(); restored = document.activeElement; requestAnimationFrame(restore);
}
function setView(view) {
  if (currentRoute?.view === view && !currentRoute.kind && !currentRoute.pin) return;
  navigate({ view });
}
function openDetail(kind, id, fromMap = false) {
  if (pendingPop) return;
  const pin = (fromMap || currentRoute?.pin) && S.selected ? S.selected : null;
  navigate({ view: S.view, ...(pin ? { pin } : {}), kind, id });
}
function previousDetail() {
  const previous = detailTrail.at(-1);
  if (previous) closeRoute(previous);
}
function showPlaceOnMap(id) {
  if (pendingPop || !mapPosition(place(id))) return;
  // One deliberate action creates one history entry. Its Back destination is
  // the dish/place the visitor actually came from, never an invented map stop.
  navigate({ view: 'map', pin: id });
  if (typeof showPlaceLocation === 'function') showPlaceLocation(id);
  focusMapPreview(id);
  requestAnimationFrame(() => focusMapPreview(id));
}
function closeRoute(target) {
  if (pendingPop) return;
  target = validRoute(target);
  const trail = historyTrail();
  let index = trail.length - 1;
  for (; index >= 0; index -= 1) {
    // Closing an overlay stays inside this visit to the current view. An old
    // map entry before a Discover journey is not the current map's close target.
    if (trail[index].view !== currentRoute?.view) { index = -1; break; }
    if (routeHash(trail[index]) === routeHash(target)) break;
  }
  if (index >= 0) {
    pendingPop = true;
    history.go(index - trail.length);
    clearTimeout(popTimer);
    popTimer = setTimeout(() => {
      if (!pendingPop) return;
      pendingPop = false; navigate(target, true);
    }, 600);
  } else navigate(target, true);
}
function closeDetail(collapse = false) {
  if (!$('detail').open) return;
  const route = currentRoute || { view: S.view };
  closeRoute({ view: route.view, ...(collapse && route.pin ? { pin: route.pin } : {}) });
}
function closePreview() { closeRoute({ view: 'map' }); }
function syncHistory() {
  clearTimeout(popTimer); pendingPop = false;
  if (!routeReady) return;
  const route = validRoute(parseRoute());
  if (!ownsHistory(route)) writeRoute(route, [], true);
  applyRoute(route);
}
function startRoutes() {
  const initial = validRoute(parseRoute()); routeReady = true; currentRoute = null;
  // Direct links receive only the base/preview needed to dismiss them safely.
  // A reload of an owned entry preserves its real visit trail without adding
  // browser history, including nested dish/place visits.
  if (!ownsHistory(initial)) {
    const trail = [], base = { view: initial.view };
    writeRoute(base, trail, true);
    if (initial.pin) {
      trail.push(base);
      writeRoute({ view: initial.view, pin: initial.pin }, trail, false);
    }
    if (initial.kind) {
      trail.push(initial.pin ? { view: initial.view, pin: initial.pin } : base);
      writeRoute(initial, trail, false);
    }
  }
  applyRoute(initial);
}
