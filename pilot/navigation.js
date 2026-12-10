'use strict';

const views = ['discover', 'map', 'library', 'saved'];
let routeReady = false, pendingPop = false, currentRoute = null;
let detailTrail = [], popTimer = null;
const parseRoute = (hash = location.hash) => GuideCore.parseRoute(hash);
const routeHash = route => GuideCore.routeHash(route);

function validRoute(route) {
  const next = { view: views.includes(route.view) ? route.view : 'discover' };
  if (next.view === 'map' && eligiblePlace(place(route.pin) || {})) next.pin = route.pin;
  if ((route.kind === 'dish' && dish(route.id)) || (route.kind === 'place' && eligiblePlace(place(route.id) || {}))) {
    next.kind = route.kind; next.id = route.id;
  }
  return next;
}
function routeDepth(route) { return (route.pin ? 1 : 0) + (route.kind ? 1 : 0); }
function navigate(route, replace = false, ownedDepth) {
  if (pendingPop) return;
  route = validRoute(route);
  const hash = routeHash(route);
  const existingDepth = history.state?.taste ? history.state.depth || 0 : 0;
  const depth = ownedDepth ?? (replace ? existingDepth : route.kind ? (route.pin ? existingDepth : 0) + 1 : routeDepth(route));
  if (hash !== location.hash || replace) history[replace ? 'replaceState' : 'pushState']({ taste: true, depth }, '', hash);
  applyRoute(route);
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
function applyRoute(route) {
  route = validRoute(route);
  const old = currentRoute;
  currentRoute = route;
  const dialog = $('detail');
  const changedView = !old || old.view !== route.view;
  if (dialog.open && (!route.kind || changedView)) {
    dialog.close();
    if (!changedView && !route.pin && S.detailFocus?.isConnected) S.detailFocus.focus({ preventScroll: true });
  }
  if (changedView) {
    closeCompact(); renderView(route.view);
    window.scrollTo({ top: S.scroll[route.view] || 0, behavior: 'instant' });
  }
  if (route.view === 'map') {
    if (route.pin) {
      const filteredOut = (S.mapArea && place(route.pin)?.area !== S.mapArea) || !mapList().some(p => p.id === route.pin);
      if (filteredOut) { S.mapArea = ''; S.mapQuery = ''; S.mapDish = ''; refreshFilter(); refreshPlaces(); }
      if (S.selected !== route.pin || $('compact').hidden) renderPin(route.pin, markerRefs.get(route.pin)?.getElement() || $('map-rows')?.querySelector('[data-place="' + route.pin + '"] button'));
    } else if (S.selected) closeCompact(true);
  } else if (S.selected) closeCompact();
  if (route.kind && (!dialog.open || old?.kind !== route.kind || old?.id !== route.id)) renderDetail(route.kind, route.id, !!route.pin);
  if (!route.kind) detailTrail = [];
  if (old?.kind && !route.kind && route.pin) $('compact').querySelector('.compact-text')?.focus({ preventScroll: true });
}
function setView(view) {
  if (currentRoute?.view === view && !currentRoute.kind && !currentRoute.pin) return;
  navigate({ view });
}
function openDetail(kind, id, fromMap = false) {
  if (pendingPop) return;
  const already = !!currentRoute?.kind;
  if (already && (currentRoute.kind !== kind || currentRoute.id !== id)) detailTrail.push({ kind: currentRoute.kind, id: currentRoute.id });
  else if (!already) detailTrail = [];
  const pin = (fromMap || currentRoute?.pin) && S.selected ? S.selected : null;
  navigate({ view: S.view, ...(pin ? { pin } : {}), kind, id }, already);
}
function previousDetail() {
  const previous = detailTrail.pop();
  if (previous) navigate({ view: S.view, ...(currentRoute?.pin ? { pin: currentRoute.pin } : {}), ...previous }, true);
}
function showPlaceOnMap(id) {
  if (pendingPop) return;
  navigate({ view: 'map' }); selectPin(id);
}
function closeRoute(target, steps) {
  if (pendingPop) return;
  const ownDepth = history.state?.taste ? history.state.depth || 0 : 0;
  if (steps > 0 && ownDepth >= steps) {
    pendingPop = true; history.go(-steps); clearTimeout(popTimer);
    popTimer = setTimeout(() => {
      if (!pendingPop) return;
      pendingPop = false; navigate(target, true, 0);
    }, 600);
  } else navigate(target, true, 0);
}
function closeDetail(collapse = false) {
  if (!$('detail').open) return;
  const route = currentRoute || { view: S.view };
  closeRoute({ view: route.view, ...(collapse && route.pin ? { pin: route.pin } : {}) }, route.pin && !collapse ? 2 : 1);
}
function closePreview() { closeRoute({ view: 'map' }, 1); }
function syncHistory() {
  clearTimeout(popTimer); pendingPop = false;
  if (!routeReady) return;
  const route = validRoute(parseRoute()), hash = routeHash(route);
  if (hash !== location.hash) history.replaceState({ taste: true, depth: 0 }, '', hash);
  if (!currentRoute || routeHash(currentRoute) !== hash) applyRoute(route);
}
function startRoutes() {
  const initial = validRoute(parseRoute()); routeReady = true; currentRoute = null;
  // Direct detail links get an owned base step. Hotel/shortlist data never
  // enters the URL, including when a visitor shares a dish link.
  const owned = history.state?.taste === true && history.state.depth === routeDepth(initial) && location.hash === routeHash(initial);
  if (!owned) {
    history.replaceState({ taste: true, depth: 0 }, '', routeHash({ view: initial.view }));
    if (initial.pin) history.pushState({ taste: true, depth: 1 }, '', routeHash({ view: initial.view, pin: initial.pin }));
    if (initial.kind) history.pushState({ taste: true, depth: routeDepth(initial) }, '', routeHash(initial));
  }
  applyRoute(initial);
}
