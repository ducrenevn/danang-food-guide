# Food guide redesign review — 10 December 2026

## Purpose

Make the existing prototype useful for choosing food and finding real places, using the successful compact, optional-guidance approach from Nhà Bếp. Work is isolated on `feat/guide-redesign-20261210`, based on `feat/guide-foundation`. Hosting remains a later owner decision.

## Implemented

- Compact Discover layout and warm paper/forest palette, with optional suggestions and direct browsing both available.
- Places as a first-class view, with personal picks, researched suggestions, meal/neighbourhood filters and dish-aware search.
- One reusable detail dialog with persistent actions, meaningful Back/Close behavior, shareable routes and reload-safe history.
- Local saved dishes and places, copied shortlists, graceful storage-denied behavior and cross-tab updates.
- Sourced map pins, numbered map/list coordination, retained viewport, selected-place preview, street-map fallback and useful list access during map failure.
- Optional hotel placement by map, coordinates/link, or explicit geolocation; browser-local persistence and honest straight-line distance sorting.
- 20 dish guides, 21 visible places, 20 sourced positions and 26 visible dish-place associations. Two incomplete suggestions remain drafts outside the build.
- 40 responsive local images: four approved selections and sixteen new representative illustrations awaiting owner review.
- Static distribution build and an embedded single-file review export, without a deployment or backend.

## Content decisions

Personal recommendations retain their provenance and any supplied approximate price. Researched places cite publisher/operator sources. Dates, meal times and missing map positions are explicit. Bà Thương is breakfast-only in the current data; Bánh Bèo–Bánh Đập is an afternoon/evening listing. Conflicting or unconfirmed information is not presented as live truth. See the separate restaurant research report for evidence and caveats.

The imagery illustrates dishes. It is not evidence of restaurant presentation. New images remain unapproved, while the four previous owner approvals are preserved.

## Verification

- Local data validation passes in normal and optimized Python execution.
- 12 Python regression tests and 22 Node regression tests pass.
- The continuation recovered the existing local redesign commits rather than rebuilding the app. Review corrected map retry state, feedback hidden behind native dialogs, Enter activation for restaurant and hotel map markers, and a standalone-export substitution that corrupted an embedded regular expression.
- The original direct browser launch was unavailable. A supported managed preview now provides browser inspection. Desktop discovery, dish/place/map navigation, modal feedback, saved-list persistence, hotel save/reload/removal, nearest-hotel sorting, and 320/390-pixel layouts have been inspected in Chromium.
- The standalone exported HTML was opened separately in the browser; its search, dish details, embedded images, map and keyboard pin selection work after the export correction.
- The automated browser suite covers Chromium, Firefox and WebKit, including 320, 390, 768 and 1366-pixel layouts. Latest run outcomes, reports and screenshots are recorded in [draft PR #2](https://github.com/ducrenevn/danang-food-guide/pull/2).
- The first CI run exposed an exact-label locator mismatch caused by option text inside a wrapping label. The test now targets each native combobox by its exact accessible name; valid source markup and all result assertions are preserved.
- Static build and single-file review export complete successfully.

## Remaining review points

The owner should review the new image choices, the expanded researched suggestions, and the overall experience on their own phone. Listings have sourced identity/address evidence, not a guarantee of current opening, menu availability or personal quality approval. Map services and directions need internet. Hotel/shortlist storage is device/browser-specific. Automatic spreadsheet synchronisation is not part of this change.
