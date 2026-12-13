# Integrated food guide · version 0.6

For product and reviewer direction, see [Product principles](../docs/PRODUCT-PRINCIPLES.md).

## Visitor journeys

Discover is a compact dish-first view with search, food categories (including Everyday drinks), grid/list options, a guide-order or A–Z sort, and optional suggestions for breakfast, dinner, local specialties, coffee or places near a hotel. Places supports restaurant/dish/neighbourhood search, meal filters, personal picks and a Sort control (Recommended, A–Z, and Nearest to my hotel when a hotel is saved). Saved holds a local shortlist and can copy its food/place content without hotel details.

Dish and place details use one native dialog with a persistent action footer. Links between dishes and places stay inside that dialog and offer an explicit Back action. Close, Escape, browser Back and map-preview collapse have separate route behavior. Old `#dish/id` and `#place/id` links remain supported. Direct map/detail links get an owned base history step; reloading does not grow that history.

Dish details retain Discover and Where to eat; Menu guide and How to eat are conditional. Where to eat has a compact List / Map switch beside Sort (see Dish map below). Where no specific venue is linked, sourced local-discovery advice may be shown. Filter physical branches before grouping brands; Map and Saved retain individual locations.

## Map

The consolidated acceptance candidate has 90 physical venues and 46 sourced positions (26 new OSM-derived records; two candidates withheld). The deployed release remains separate. Unmapped venues stay in the list. Every coordinate has provenance; neighbourhood demo positions have been removed. Directions use Google Maps name/address parameters and an optional Place ID, not an invented coordinate.

Leaflet 1.9.4 JavaScript and CSS are served locally, with upstream integrity checks and license retained. MapLibre GL JS 5.24.1 and its Leaflet bridge 0.1.4 load lazily for OpenFreeMap Liberty. The style removes competing commercial POI and house-number symbols while retaining streets, geography and neighbourhoods. The style is restyled client-side (calm palette, Vietnamese-first labels, a landmark allowlist, compact pins at city zoom). OpenStreetMap tiles appear during vector loading and remain the automatic fallback if WebGL, style or renderer fails. Library/tile failures leave the place list and directions usable. Attribution stays visible; there is no tile prefetch or offline map download.

Numbered map pins match the list. Co-located venues remain separately selectable via the list and a compact same-location switch; do not offset coordinates. Venue coordinate attribution is shown beside the map independently of tile status. Restaurant previews are text-only. Selected pins have a size/outline cue, and Enter/Space activation is supported. Filter choices preserve keyboard focus. The map retains its viewport between compact preview and details, with selected-pin overlap adjustment.

## Dish map

Inside a dish's Where to eat tab, **List** (the default) and **Map** show the same eligible physical places. The map is created only when Map is chosen, shows every eligible mapped branch for that dish (not just the first page or an expanded brand group), lists every place in the current Sort order, pinned or address-only, each with its address and Directions (pins are numbered 1…n in that order). Choosing a pin or row shows a text-only summary with Details and Directions; branches that share a coordinate keep one point, are never offset and are reached from each other or the list. A dish with one pin opens at neighbourhood zoom with that place selected; a dish with no confirmed pin does not offer the Map option and keeps its address list, Directions and a "Map pins pending" note. The row action that leaves the dish for the whole-city map is **City map**; **List** / **Map** switch only the dish's own view. Choosing a dish tab always pins the tab row at the top of the dialog so its content clears the footer, and a keyboard selection moves focus to the summary (with a **Back to list** control). A saved hotel is an optional, non-interactive orientation marker and supplies the same straight-line distances as elsewhere; it is never sent anywhere.

`pilot/dishmap.js` owns the embedded renderer. It does not use the main map's singleton state (`liveMap`, `basemapLayer`, generation counters); each view owns its Leaflet map, layers, resize observer, timers, fetch and request generation, and releases them when hidden, when the tab or mode changes, when the dialog closes or is re-rendered, and after a failure. It reuses the Liberty style transform, loaders, attribution and venue coordinate credit. While the main Map view (with a vector layer) is behind the dialog the embedded map uses OpenStreetMap raster tiles so only one vector renderer is active. On touch screens a one-finger drag scrolls the dialog until **Move map** is chosen. Back from a place restores the dish, tab, mode, sort, selection and camera through the same history entry; Escape and Close are unchanged.

## My hotel

Open the hotel shortcut from any view. Enter an optional name and choose a point with the map crosshair. Alternatively request current location or paste a full Google Maps coordinate link. Short links without embedded coordinates are not resolved by a server. Camera-centre URLs are explicitly distinguished from place-pin URLs.

Saving uses browser-local `taste-hotel` storage and verifies the complete saved record. Blocked storage is reported as session-only. Edit/remove and changes from another tab update marker and distances. Geolocation is never requested automatically. Hotel values are treated as text, kept out of shared links, and omitted from copied shortlists.

Distances are straight-line estimates from sourced place positions. They are not walking times or routes. Places without positions sort last. A hotel location is an orientation reference and does not imply a user is currently there.

## Photography

43 of 50 guides have representative local illustrations: 86 WebPs (480/960), 6,605,470 bytes total; four owner-approved, 39 pending owner acceptance. Seven everyday drinks use neutral fallbacks. Restaurant cards, map previews and details are text-only; no associated dish-image fallback. Existing responsive assets and approval states remain unchanged. Cards reserve layout space; failed images retain usable text.

## Verification and release scope

`npm test` checks data integrity and regression behavior for search, routing helpers, coordinate provenance, hotel persistence and map filtering. `npm run test:browser` runs the current regression suite across Chromium, Firefox and WebKit, including 320/390/768/1366 px views. The GitHub Actions workflow retains screenshots and its HTML report.

This branch is a consolidated review candidate; no production merge, Pages configuration or Cloudflare deployment is implied. See [consolidated acceptance](../docs/CONSOLIDATED-ACCEPTANCE-2026-12-11.md).
