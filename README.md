# Taste Da Nang

A compact English-first food companion for Đà Nẵng. Discover and understand local dishes, learn how to choose and order, find a curated place, save a shortlist and use a private hotel reference.

## Start here

**[Product principles, editorial standard and reviewer guide](docs/PRODUCT-PRINCIPLES.md)** is the consolidated entry point for contributors, development and independent reviewers. It records the local-friend concept, four dish intentions, individualized menu guidance, authenticity and evidence rules, branch grouping, privacy, simplicity and review criteria.

- [Current data contract](docs/DATA-CONTRACT.md)
- [Selective menu organization](docs/MENU-GUIDE-ORGANIZATION-2026-12-11.md)
- [Media policy and venue sourcing](docs/MEDIA-POLICY-AND-VENUE-SOURCING-2026-12-11.md)
- [Content quality and contributions](docs/CULINARY-CONTENT-QUALITY-AND-CONTRIBUTIONS.md)
- [Runtime guide](pilot/README.md)

## Working edition

The integrated working edition uses `feat/guide-foundation`; the current entry point opens `pilot/`. At the documentation baseline (11 December 2026, commit `442c5c3dc26d829a5c030fa910c07e8021c88bdc`):

- 43 dish records, 90 physical place records including three drinks venues, and 107 dish-place associations.
- Optional branch grouping with independent location evidence, directions and saved state. 20 place records have coordinates; address-only listings remain useful without invented pins.
- Discover, Places, Map, Saved, optional hotel reference, search and meal/neighbourhood filters, and adaptive dish intentions.
- Five longer menus use dish-specific expandable groups; all 52 existing options across those menus were retained. Short menus stay simple.
- 20 representative dish illustrations in the previous photography checkpoint (four owner-approved; 16 preview-reviewed, pending final approval); 23 missing. Venue cards/details use text-only presentation unless authentic rights-cleared branch media is ready.

These are dated source/checkpoint counts, not independent editorial acceptance or a live-health assertion. Check the actual release ref, Actions, deployment and hosted app separately. The latest menu commit's [CI run](https://github.com/ducrenevn/danang-food-guide/actions/runs/48716652155) completed successfully during this documentation pass; hosted acceptance was not reverified. Earlier review and architecture reports are retained as historical records, not current release instructions.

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

Representative AI dish illustrations may be used selectively and disclosed. Venue presentation must use authentic exact-branch rights-cleared imagery or no imagery; no generated restaurant scenes or restaurant-specific serving substitutes. See the media policy. Third-party assets retain their own licences; no open-source licence for project content or code is granted at present.

Leaflet is vendored with its licence; OpenFreeMap Liberty with OpenStreetMap fallback is the current map approach. Keep attribution visible. See the runtime guide.

## Review and changes

Prefer incremental changes and stable IDs; use content before changing the architecture. Review against the [product principles checklist](docs/PRODUCT-PRINCIPLES.md#11-reviewer-checklist-review-method-not-additional-feature-requirements), validate evidence and test affected journeys. Preserve rollback and distinguish build/CI success, editorial acceptance and actual deployment. A review branch or documentation commit does not itself authorize release or hosting changes.
