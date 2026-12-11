# Taste Da Nang

A compact English-language food companion for Đà Nẵng. Discover local dishes, choose a researched place, save a shortlist, and mark a hotel as a private point of reference.

## Current development preview

The 10 December 2026 redesign is on `feat/guide-redesign-20261210`, based on `feat/guide-foundation`. The root opens the integrated guide in `pilot/`. This is a review build; creating the branch does not merge or deploy it.

- 20 dish guides and 21 visible places, including five personal recommendations.
- 20 source-backed map positions. A listing without a sourced position remains available in the list and directions.
- 40 optimized local WebP assets: 480 and 960 pixels for each dish. Four owner-approved selections are retained; sixteen new illustrative images await owner review.
- Browser-local hotel and saved list, optional geolocation on request, and straight-line hotel distances.
- Search, meal and neighbourhood filters, optional guided suggestions, and accessible map/list/detail journeys.

## Run and review

Use Node.js 22 or later and Python 3.

```sh
npm ci
npm run preview
```

Open http://127.0.0.1:8018/pilot/.

```sh
npm test
npm run build
npx playwright install --with-deps chromium firefox webkit
npm run test:browser
npm run review
```

`build` writes a static review site to `dist/`. Only verified place listings and their associations are included. Dish editorial content and newly generated imagery are still owner-review material. `review` creates `review-output/Taste_Da_Nang_Review.html`, a self-contained copy with embedded data, dish images and the Leaflet runtime. It needs internet for map tiles and external directions. Its saved list is scoped to the browser/file origin and does not sync with a hosted copy.

## Project structure

- `pilot/`: current application, CSS, navigation and map/hotel behavior.
- `data/`: canonical taxonomy, dishes, places and dish-place links; drafts remain in source for further research.
- `images/food/`: optimized, local representative dish images.
- `docs/RESTAURANT-RESEARCH.md`: source checks, exclusions and coordinate precision.
- `docs/PHOTO-MANIFEST.json`: image prompts, provenance, approval state and checksums.
- `tests/` and `scripts/`: data validation, browser regression tests, build/review export.
- `css/` and `js/`: retained foundation files; the current entry point uses `pilot/`.

## Data and privacy

Places distinguish personal picks from researched suggestions. Source dates are shown in details. Prices are optional; owner estimates are labelled, and the app makes no open-now or live-price claim. Map coordinates need separate provenance. No invented neighbourhood demo pins are used.

Hotel names and coordinates remain in local browser storage, are not added to public data, and are excluded from shared route links and copied shortlists. Map providers receive normal map requests. Directions open Google Maps only when selected. There is no account, analytics or backend.

The owner intake spreadsheet is a separate editorial source. This app does not expose its ID, request its contents from visitors, or claim automatic live synchronisation.

## Map and image attribution

Leaflet 1.9.4 is vendored with its license. OpenFreeMap Liberty is the preferred visual map, with OpenStreetMap raster fallback; provider attribution remains visible. Only visible tiles are requested. See `pilot/README.md` for runtime details.

Dish images are AI-generated representative illustrations, not photographs of meals served by the listed restaurants. Individual image disclosures are available in dish details. No open-source license for project content or code is granted at present; third-party assets retain their own licenses.

## Culinary architecture development

The architecture work is isolated on feat/culinary-architecture-20261211. See docs/CULINARY-ARCHITECTURE-IMPLEMENTATION-2026-12-11.md and docs/DATA-CONTRACT.md. Current live and culinary branches remain independent. The generated dist/ and standalone review use the same public catalogue projection; the Git repository itself is public. No private research intake belongs in Git. No deployment or hosting configuration changes are part of this architecture branch.

## Integrated culinary review — 11 December 2026

Review branch only. Combines the culinary architecture checkpoint and working catalogue: 43 dishes, 87 physical places, 107 associations. Confirmed chain candidates have explicit grouping metadata (Yen, Kin Kin, Thai Market); no inherited branch evidence or prices. Restaurant cards and details are text-only, including dish-guide links, until authentic licensed branch imagery is supported. Food imagery remains on dish pages with disclosure. Twenty image records, four owner-approved; 23 missing. New content and grouping metadata still require independent acceptance. Run npm test, npm run build, npm run test:browser and npm run review. No production merge or deployment.
