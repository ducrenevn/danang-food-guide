# Taste Da Nang

A compact English-first food companion for Đà Nẵng. Discover and understand local dishes, learn how to choose and order, find a curated place, save a shortlist and use a private hotel reference.

## Start here

**[Product principles, editorial standard and reviewer guide](docs/PRODUCT-PRINCIPLES.md)** is the consolidated entry point for contributors, development and independent reviewers. It records the local-friend concept, four dish intentions, individualized menu guidance, authenticity and evidence rules, branch grouping, privacy, simplicity and review criteria.

- [Current data contract](docs/DATA-CONTRACT.md)
- [Selective menu organization](docs/MENU-GUIDE-ORGANIZATION-2026-12-11.md)
- [Media policy and venue sourcing](docs/MEDIA-POLICY-AND-VENUE-SOURCING-2026-12-11.md)
- [Content quality and contributions](docs/CULINARY-CONTENT-QUALITY-AND-CONTRIBUTIONS.md)
- [Runtime guide](pilot/README.md)

## Working edition and acceptance candidate

The published working edition remains `feat/guide-foundation`; the baseline for this integration is `f73b918b00246cc3efc89415a4c04f74c5cb8785` (43 illustrated dishes, 90 venues, 107 associations, 20 sourced positions). This **consolidated acceptance candidate is not yet deployed**.

- 50 food and drink guides, 90 physical venue records including three drinks venues, and 107 dish-place associations.
- 46 venue records have sourced coordinates (26 new OSM-derived records); 44 have no pin, including two research candidates withheld during integration. Directions remain usable.
- Discover includes seven everyday drink guides; chè has ten options. Recommended, alphabetical and optional hotel-distance sorting reuse existing views.
- 43 existing representative dish illustrations, 86 responsive WebPs (four owner-approved, 39 pending). Seven new drinks use the neutral fallback. Restaurant cards, map previews and details do not reuse dish imagery.
- OpenFreeMap Liberty styling refined; existing OSM raster fallback, local hotel and Saved behavior preserved.

See [integration review](docs/CONSOLIDATED-ACCEPTANCE-2026-12-11.md), [product backlog](docs/PRODUCT-BACKLOG.md), and [venue coordinate data attribution](data/README.md). Dated reports are historical; check the actual release ref, CI and deployment for public status.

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

`build` writes a static site to `dist/`. Browser, static build and standalone review use the shared public catalogue projection (see the contract for the narrow compatibility exception). `review` creates `review-output/Taste_Da_Nang_Review.html`, a self-contained review copy with embedded public data, referenced dish images and the Leaflet runtime. Internet is needed for map tiles and external directions; saved data is browser/file-origin scoped and not synced.

## Project structure

- `pilot/`: current application, CSS, navigation and map/hotel behavior.
- `data/`: canonical taxonomy, dishes, places, dish-place links and reusable dish guidance.
- `images/food/`: optimized local representative dish images.
- `docs/`: product principles, data contract, research/quality notes, architecture and historical review evidence.
- `tests/` and `scripts/`: data validation, browser regression tests, build/review export.
- `css/` and `js/`: retained foundation files; current entry point uses `pilot/`.

## Data, privacy and imagery

Place records distinguish personal and researched provenance. Source dates are shown in details; estimates and reported hours are not live prices or open-now claims. Coordinates require separate evidence. Hotel names/coordinates stay in browser-local storage and are excluded from copied shortlists and shared links. Geolocation only on explicit request. No account, analytics or backend. Map providers receive normal map requests; directions open Google Maps when selected.

The repository is public, including development branches. Private collection and friend contributions stay outside Git and are not automatically synchronized or published. Do not commit private intake details, spreadsheet identifiers or visitor data.

Representative AI dish illustrations may be used selectively and disclosed. Venue presentation must use authentic exact-branch rights-cleared imagery or no imagery; no generated restaurant scenes or restaurant-specific serving substitutes. See the media policy. Third-party assets retain their own licences. OSM-derived venue coordinate data is available under ODbL 1.0 as documented in [data/README.md](data/README.md); no general open-source licence for unrelated original code or content is granted here.

Leaflet is vendored with its licence; OpenFreeMap Liberty with OpenStreetMap fallback is the current map approach. Keep attribution visible. See the runtime guide.

## Review and changes

Prefer incremental changes and stable IDs; use content before changing the architecture. Review against the [product principles checklist](docs/PRODUCT-PRINCIPLES.md#11-reviewer-checklist-review-method-not-additional-feature-requirements), validate evidence and test affected journeys. Preserve rollback and distinguish build/CI success, editorial acceptance and actual deployment. A review branch or documentation commit does not itself authorize release or hosting changes.
