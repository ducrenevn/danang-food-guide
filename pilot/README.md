# Integrated food guide · version 0.6

## Visitor journeys

Discover is a compact dish-first view with search, food categories (including Everyday drinks), grid/list options, a guide-order or A–Z sort, and optional suggestions for breakfast, dinner, local specialties, coffee or places near a hotel. Places supports restaurant/dish/neighbourhood search, meal filters, personal picks and a Sort control (Recommended, A–Z, and Nearest to my hotel when a hotel is saved). Saved holds a local shortlist and can copy its food/place content without hotel details.

Dish and place details use one native dialog with a persistent action footer. Links between dishes and places stay inside that dialog and offer an explicit Back action. Close, Escape, browser Back and map-preview collapse have separate route behavior. Old `#dish/id` and `#place/id` links remain supported. Direct map/detail links get an owned base history step; reloading does not grow that history.

## Map

The canonical dataset has 21 visible venues and 20 sourced positions. Unmapped venues stay in the list. Every coordinate has provenance; neighbourhood demo positions have been removed. Directions use Google Maps name/address parameters and an optional Place ID, not an invented coordinate.

Leaflet 1.9.4 JavaScript and CSS are served locally, with upstream integrity checks and license retained. MapLibre GL JS 5.24.1 and its Leaflet bridge 0.1.4 load lazily for OpenFreeMap Liberty. The style removes competing commercial POI and house-number symbols while retaining streets, geography and neighbourhoods. The style is restyled client-side (calm palette, Vietnamese-first labels, a landmark allowlist, compact pins at city zoom). OpenStreetMap tiles appear during vector loading and remain the automatic fallback if WebGL, style or renderer fails. Library/tile failures leave the place list and directions usable. Attribution stays visible; there is no tile prefetch or offline map download.

Numbered map pins match the list. Selected pins have a size/outline cue, and Enter/Space activation is supported. Filter choices preserve keyboard focus. The map retains its viewport between compact preview and details, with selected-pin overlap adjustment.

## My hotel

Open the hotel shortcut from any view. Enter an optional name and choose a point with the map crosshair. Alternatively request current location or paste a full Google Maps coordinate link. Short links without embedded coordinates are not resolved by a server. Camera-centre URLs are explicitly distinguished from place-pin URLs.

Saving uses browser-local `taste-hotel` storage and verifies the complete saved record. Blocked storage is reported as session-only. Edit/remove and changes from another tab update marker and distances. Geolocation is never requested automatically. Hotel values are treated as text, kept out of shared links, and omitted from copied shortlists.

Distances are straight-line estimates from sourced place positions. They are not walking times or routes. Places without positions sort last. A hotel location is an orientation reference and does not imply a user is currently there.

## Photography

All 20 dishes have local responsive WebP imagery. Four selected images remain owner-approved: Mì Quảng v1, Bánh xèo v2, Bò né v1 and Cà phê muối v2. Sixteen new images are proposed for review. Images are representative AI-generated dish illustrations, never restaurant-specific photography. The complete image set is approximately 2.97 MiB; the 480 px set is approximately 771 KiB. Cards lazy-load after the first row; dimensions reserve layout space and failed images retain useful text.

## Verification and release scope

`npm test` checks data integrity and regression behavior for search, routing helpers, coordinate provenance, hotel persistence and map filtering. `npm run test:browser` runs 13 scenarios across Chromium, Firefox and WebKit, including 320/390/768/1366 px views. The GitHub Actions workflow retains screenshots and its HTML report.

This branch is a review deliverable. No merge, Pages configuration or Cloudflare deployment is implied. Current verification results are recorded in `docs/REDESIGN-REVIEW.md`.
