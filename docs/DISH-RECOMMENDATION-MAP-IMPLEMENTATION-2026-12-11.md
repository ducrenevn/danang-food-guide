# Taste Da Nang — dish recommendation map: implementation record

Branch `feat/dish-recommendation-map-20261211`, started from published release `c473fbfb33b518548abf3bb6582604bb22c84451` (plus the documentation-only handoff commit `7fa4388`). Direction: [dish recommendation map and final review handoff](DISH-RECOMMENDATION-MAP-AND-FINAL-REVIEW-2026-12-11.md). No catalogue, association, coordinate, image, schema, provider or hosting change. Nothing is merged or deployed by this work. The later stabilization pass that resolved the independent review's findings is recorded in [FINAL-STABILIZATION-2026-12-12.md](FINAL-STABILIZATION-2026-12-12.md); where it changed a decision below, the note says so.

## What was built

A compact **List / Map** switch beside Sort in a dish's existing *Where to eat* tab. List remains the default and the map is created only when Map is chosen.

| Concern | Decision |
| --- | --- |
| Which places | Exactly the dish's eligible physical associations (`dishPlaces`), filtered and sorted before any grouping. All eligible mapped branches are pinned, not the first page of six recommendations or an expanded brand group. One pin per physical branch; no brand centroid. |
| Not on the map | Every place is listed under the map in the chosen sort order (numbered when pinned, an "address only" row with its address otherwise), each with Directions. The map count says `4 of 9 locations on the map · 5 address only`. *(Stabilization: one ordered list; previously pinned rows came first.)* |
| Selection | A pin or a row selects a place and shows a text-only summary (kicker, name, area, branch address, dish order note, hotel distance) with **Details** and **Directions**. Marker Enter/Space and row buttons work from the keyboard. A selection is announced in a polite live region. |
| Zero / one / many | No pins: the List / Map switch is not offered at all; the list keeps every place, its address and Directions, with a "Map pins pending" note. *(Stabilization: previously the Map option led to an explanation.)* One pin: neighbourhood zoom (16) and the place is already selected. Several: fit to the pins. |
| Shared coordinates | `GuideCore.dishMapModel` keeps one point, separate numbers and `sharedWith`. Markers are never offset. The summary offers "Also at this location" buttons and every place is also a row. |
| Hotel | Optional. A non-interactive marker (`aria-hidden`) and the existing straight-line distance labels and sort. The hotel joins the initial fit only when within 3 km of a pinned place. Nothing hotel-related enters a URL, history state, request or record (asserted). |
| Pin numbers | Number = position in the current Sort order, so "Nearest to my hotel" makes pin 1 the closest. Changing Sort renumbers the pins without moving the camera. |
| Visual coherence | Same markers, palette, Liberty style transform, attribution and venue coordinate credit as the main map (the credit now comes from one shared helper). Tile and venue-coordinate attribution are always visible. Previews contain no images. |

## Isolation and lifecycle

`pilot/basemap.js` keeps singleton renderer state tied to `liveMap`. The new `pilot/dishmap.js` does not touch it. Each embedded view owns its Leaflet map, layer group, optional vector layer, `ResizeObserver`, timers, `AbortController` and request generation, and shares only pure helpers (script/style loaders, `simplifyStyle`, attribution, credit).

- **Lazy:** no Leaflet, tile, MapLibre or style request until Map is chosen (asserted).
- **Show/hide:** the map mounts only when its frame has a size. Switching to List, to another dish tab, closing the dialog, re-rendering the dialog or navigating tears the map down (vector layer, Leaflet map, timers, in-flight fetch). A late provider response after teardown is discarded (asserted, including a held script).
- **Dialog closing** disposes the map synchronously in `applyRoute`; the dialog `close` event is a safety net. One embedded map exists at a time.
- **Resize/orientation:** the observer calls `invalidateSize`; a pin that leaves the comfortable area is panned back.
- **Failures:** vector provider failure or a 12 s timeout falls back to OpenStreetMap raster tiles with every pin; raster failure shows "Map tiles unavailable" plus Retry; a Leaflet load failure shows a message with the full list and Retry. The list and directions are always usable.
- **Two vector renderers:** while the main Map view (with a vector layer) is behind the dialog, the embedded map uses raster tiles. See limitations.
- **Touch:** on `(pointer: coarse)` screens one-finger drag scrolls the dialog; **Move map** enables drag and pinch until **Done**. Zoom buttons are 44 px. Mouse and keyboard users are unaffected (wheel never zooms; arrows pan when the map has focus).

## Navigation, history and focus

The embedded map keeps its own selection and never touches the main map's selected pin, filters, camera, hotel placement or basemap (asserted against `liveMap`, `S.selected`, filters and the vector layer). Mode, selection and camera are written with `history.replaceState` on the dish's own entry beside the existing `dishTab`, `dishPlaceOrder` and `dishPlaceLimit`. Details pushes the place route as before. Back (the dialog button or the browser) rebuilds the dish with Where to eat, Map, sort, the selected place and the camera restored, and focus on that place's Details button. Close and Escape are unchanged. A new visit starts from List. No new route, hash form or nested dialog.

## Verification

- `npm test` equivalents: both validator modes pass; 20 Python and 44 Node tests pass (5 new for `GuideCore.dishMapModel`: order and numbering, address-only rows, shared points without offsets, no centroids, invalid positions).
- Static build and standalone review export succeed; the export includes `dishmap.js` and its parse/identity test was extended. The dish map was also exercised in the single-file review export with real tiles.
- Browser: the complete suite (108 tests × Chromium, Firefox and WebKit = 324) passes locally. 22 tests are new: default List and lazy loading; all eligible pins beyond the first page; zero/one/several; pin, row and keyboard selection; Details/Back (button and browser) restoring everything; sorting; co-located venues; hotel and privacy; provider/tile/library failure and Retry; repeated open/close and tab/mode release; vector add/remove balance; slow-load teardown; main-map independence; touch Move map; scrolling a distant selection into view; and 320/390/768/1366 px checks of overflow, 44 px targets, pin containment, visible attribution and resize.
- Real rendering (Chrome with software GL against OpenFreeMap) was inspected at 320, 390, 768 and 1366 px for Phở (4 pins of 9), Dim sum (1 of 4), Lẩu (0 of 3), Mì Quảng (6 of 6, touch) and a saved hotel. Automated tests stub the vector provider because CI cannot rely on WebGL or the network; real vector drawing is a manual check.
- CI: this branch is added to the workflow's push list (the existing `pull_request` trigger covers only `main`). The result for the exact head is recorded on the pull request.

## Limitations and remaining issues

1. **Raster tiles behind a vector main map.** Opening a dish over the main Map view (route `#map/pin/…/dish/…`) uses OpenStreetMap tiles instead of the calm Liberty style, to keep one active vector renderer. The look differs only on that path; pins, attribution and behaviour are identical.
2. **Moving the map on touch needs a deliberate "Move map".** This prevents trapping scroll but adds a control. Zoom buttons work without it.
3. **Restored camera is exact.** After Back the camera is as the visitor left it even if the selected pin is outside the frame; the summary names the place. Rotating the device between leaving and returning can leave some pins outside the frame until the visitor zooms out.
4. **Pins are numbered by sort order,** so numbers change with Sort. They are orientation labels, not stable IDs.
5. ~~Two similar names.~~ Resolved in the stabilization pass: the row action that leaves the dish is **City map** ("Show on city map" in a place); **Map view** / **List view** belong to the dish.
6. ~~Zero-pin dishes still show the Map option.~~ Resolved in the stabilization pass: the option appears only when a dish has at least one confirmed pin.
7. **Compact rows repeat some list content** (name, area, distance, Directions) so the map is self-sufficient; the List view remains the richer view (descriptions, prices, Save, brand grouping, pagination).
8. **Hotel in the initial fit** uses a 3 km proximity rule. It is a presentation heuristic, not a data rule.
9. **Real vector tiles are not covered by CI.** Provider outages and WebGL absence are tested through stubs and the raster fallback.
10. **Pull request.** The repository connector available in the authoring environment cannot create pull requests, so the pull request is opened from the pushed branch.

No change to `DATA-CONTRACT.md` was needed: the feature adds no field, record type or provider.
