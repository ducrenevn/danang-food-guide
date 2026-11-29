# Da Nang Food Guide
A mobile-first, English-language local guide for short visits, reusable for future guests. Foundation only; not a verified visitor directory.

## Run locally
From repository root: `python -m http.server 8000`, then open http://localhost:8000. No build or dependencies. JSON fetch requires HTTP, not file://.
Run `python scripts/validate.py` for data integrity checks.

## Architecture
- index.html: accessible semantic shell
- css/site.css: provisional mobile-first styling
- js/app.js: rendering, search and category filters
- data/: canonical dishes, places, experiences, and future dish/place associations
- docs/: scope, data contract and independent review brief
- images/: reserved for licensed or original photographs

After independent review and owner approval, merge and configure GitHub Pages from main/root. No deployment configuration is included. A downloadable offline HTML build is a future optional deliverable, not supported by this scaffold.
