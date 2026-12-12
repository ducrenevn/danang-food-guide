# Taste Da Nang — final stabilization pass (PR #17)

Scope: the independent product review by Sol ([review document](https://github.com/ducrenevn/danang-food-guide/blob/review/sol-independent-product-20261212/docs/INDEPENDENT-PRODUCT-REVIEW-SOL-2026-12-12.md), candidate `522881f`). This pass resolves findings **I1–I5** and the minor terminology, toolbar and privacy items. It preserves the design, provider strategy and static architecture and adds no feature. Culinary content, venue coordinates and their evidence, catalogue records, associations and images are untouched, and no data file changed. Nothing is merged or deployed by this work.

Each finding was reproduced on the unmodified candidate first. The measured values matched the review (for example, at 1366×704 the first recommendation started at y=642 under a footer at y=595; after Enter on the last map row focus sat at y=1126 with the scrollport ending at y=595; the 1280×720 map ended at y=768 under a floating bar at y=634). The new regression tests fail on the candidate and pass now.

## Disposition of each finding

| Finding | Disposition | What changed |
| --- | --- | --- |
| **R1** coordinate rights | **Out of scope, still open.** | A separate licensing workstream. No coordinate, source or evidence field was changed. The place view now exposes a link to a pin's own evidence in *Sources and notes* (see I5), which makes the existing evidence easier to follow but does not resolve the licensing question. |
| **I1** tab content behind footer | **Fixed** | Every user activation of a dish tab (click, arrow keys, the persistent action) pins the tab row at the top of the dialog body, so the panel heading and first useful content are above the footer at 1366×704, 1280×720, 390×844 and 320×640. The compact header names the dish once the hero title has scrolled away. First opening of Discover keeps the hero. On Where to eat the footer's primary action is hidden so the places get its room; the Discover tab is the way back. |
| **I2** keyboard row selection | **Fixed** | Enter/Space on a map row moves focus to the selected summary heading, scrolled fully clear of the sticky tabs; Tab then advances through the summary actions; **Back to list** returns to the originating row. Pointer selection does not move focus. The summary scroll uses `start` alignment if it is taller than the visible area. |
| **I3** first-screen alignment | **Fixed** (see limits) | Discover compacts its preamble on short screens, and uses a wider photo frame only at heights ≤ 740 px, so the whole first row of names clears the navigation. The main Map fits its canvas, attribution, venue credit and (phones) *Browse places* above the navigation, measured in document space so scroll position does not matter; heading and hotel share a row on short desktops. Places uses short filter defaults, a complete hotel headline, **Reset** only when it can change a filter, and Sort beside its field. The dish toolbar's List / Map and Sort share one height and edge and stack full width below 380 px. |
| **I4** map promise vs. pins | **Fixed** | **Map** is offered only when at least one place has a confirmed pin (11 dish guides with places have none). Address-only recommendations keep the list, Directions and a "Map pins pending" note. Address-only rows and summaries show their address (so "10 An Thượng 5" is visible for Epic). The row action that leaves the dish is **City map** (and **Show on city map** in a place). |
| **I5** sort and evidence | **Fixed** | The comparison list follows the chosen sort across pinned and address-only rows (A–Z puts Epic before KHONG); pin numbers come from the mapped subset in that order; unknown distances stay last. A branch's own price from the association (`priceVnd`) shows with its unit on the recommendation, the place view and the map summary; the association's check date shows once, and not when the note already states it. The place view lists association sources (the branch sources, for the three associations whose sources the place record lacks) and the pin's own evidence in *Sources and notes*. |
| Terminology | **Fixed** | Discover: **All drinks** and **Everyday drinks** (it was an ambiguous superset); image-free cards use a neutral mark instead of repeating the name and "Explore the dish"; the chooser keeps a short visible label on phones and offers **Set my hotel** until a hotel exists. Places: *All areas*, *All picks*, *All types* replace the three "All places". |
| Toolbar alignment | **Fixed** | See I3. |
| Hotel privacy disclosure | **Fixed** | The hotel editor's note and the Directions link's description say that Directions sends the saved coordinates to Google Maps and that the map loads tiles for the area shown, and that the hotel is never in the page address or a copied shortlist. The deliberate export is unchanged. |
| Rendering upkeep | **Left as is, by the review's own advice** | Raster is still warmed while the vector style loads. Provider lifecycles were not merged. No cold-load profiling was done, so there is no evidence to act on. |

## Decisions worth a second look

- **Association price vs. prose.** The data already carries prices in prose notes. The structured chip is the canonical display (unit, range) and the date is not repeated when a note carries it. Notes were not edited. Where a note and the chip both state the figures there is still some redundancy; removing it needs an editorial change, which is out of scope.
- **Drink categories.** The *Coffee & drinks* chip meant *all drinks*, a superset of *Everyday drinks*, and an existing test asserts that behaviour, so it is relabelled rather than redefined. The chooser entry *A coffee break* therefore still lands on all drinks. Redefining the category as coffee-only is a product decision.
- **Footer on Where to eat.** The primary action is hidden there instead of being relabelled. A task-specific replacement (for example Directions for a selected place) would be a new feature.
- **Back to list** appears only after a keyboard selection, so pointer layouts and their scroll behaviour are unchanged.
- **Height-triggered CSS** (`max-height: 800px` / `740px` / `760px` media queries plus the JS map fit) is deliberately narrow; taller screens keep the previous layout.

## Limitations and remaining issues

1. **R1 is not resolved** and is the release gate the review named.
2. **320×640 cannot fit everything.** The map canvas (240 px minimum, 200 px on phones under 700 px tall, where the hotel subtitle is also hidden), its in-canvas attribution and the zoom controls clear the navigation; the venue credit and the *Browse places* summary fall below the fold there. They fit at 390×844 and on short laptops.
3. **Hotel editing** suspends the map fit so the canvas does not resize while a hotel is placed; it refits when editing ends.
4. **Heading under the tabs after choosing Map** on very short phones: the map is revealed as a whole, so "Where to try …" can sit just behind the sticky tabs while the switch, count and map stay visible.
5. **Terms for counts** still mix "places", "locations" and "recommendations" (grouped branches). Aligning them is an editorial and copy decision.
6. **WebKit tab order.** WebKit skips links when tabbing, so the next stop after the summary heading is **Details**; Chromium and Firefox stop on **Directions** first. Both are summary actions.
7. **Vector drawing** is checked manually (real provider, software GL, four sizes, no page errors); CI stubs the provider as before.
8. **Linux CI fonts are wider than local Windows fonts.** The first two CI runs on this branch failed only on Linux: a Places hotel headline truncated at 390 px, and the 320×640 map preamble was taller than the fixed 240 px canvas minimum allowed. Both were reproduced on Linux (WSL, same Python server and Playwright as CI), fixed (headline wraps; the phone canvas minimum and subtitle adapt to height) and given regression tests. A wide-font (Verdana) run of the full suite also passed on all three engines.
9. **Focus-restore race (found, fixed).** An existing sorting test failed intermittently on Linux (about 1 in 3 on the baseline too). Cause: after a dialog closed, the frame-delayed retry of focus restoration could pull focus back to the opener after the visitor had already moved to the next control. The retry now stands down once focus has moved elsewhere; a deterministic regression test holds the animation frame to prove it, and fails without the fix on all three engines.
10. **Hosted check.** The review noted the published Pages site differs from this candidate. That is a release-packaging check and is not changed here.

## Verification

All of the following were run locally on the final head unless noted.

- Data validator in both modes, 20 Python tests, 45 Node tests (one new `dishMapModel` case), static build and review export.
- Browser: the whole suite on Chromium, Firefox and WebKit. 62 new tests per engine in `tests/browser/stabilization.spec.cjs`, each run at 1366×704, 1280×720, 390×844 and 320×640 where height matters: tab reveal (pointer, keyboard, persistent action, menu guide); Enter/Space focus and the unobscured scrollport; Back restoring tab, order, mode, selection and focus; Map option presence for every dish (data-driven); addresses and counts; City map; sort order and pin numbering (A–Z and distance); association prices and sources; Discover first row against the navigation; main Map (fresh and with a saved hotel) canvas/attribution/credit/Browse against the navigation, including a resize; Places toolbar; toolbar alignment; terminology; hotel disclosure; footer.
- Existing tests that encoded replaced behaviour were updated (labels *City map* / *Show on city map* / *All drinks* / *All types*, the zero-pin Map state, and the footer action on Where to eat); no assertion was weakened otherwise.
- Real rendering (Chrome, software GL, real OpenFreeMap and OpenStreetMap) of the dish map at the four viewports: vector style loaded, four pins, attribution visible, keyboard focus inside the clear area, no page errors.
- CI for the exact final head is recorded on the pull request.
