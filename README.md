# Da Nang Food Guide

A mobile-first English-language local guide for short visits. Foundation under review; no verified recommendations yet.

## Local preview
From repository root run `python3 -m http.server 8000`. Visit http://localhost:8000/?preview=1 to see the three draft dish samples. The normal visitor view hides drafts and retired entries. Preview is a presentation filter, not access control; never commit confidential content.
Run `python3 scripts/validate.py` and `python3 -m unittest discover -s scripts -p 'test_*.py'`.

## Architecture
- index.html / css/site.css / js/app.js: semantic static interface; no dependencies
- data/: canonical taxonomy, dishes, places (food and experiences), dish-place links
- docs/: scope, data contract, review and decision record
- images/: licensed or original photos only

After review and owner approval, merge and configure GitHub Pages from main/root. No deployment configured. Offline export and live map deferred. Serve via HTTP; file:// is unsupported.
Content and code: no open-source license granted at present; third-party assets retain their respective rights.

## Design pilot
The integrated mobile prototype is at [pilot/](pilot/). For local testing open http://localhost:8000/pilot/. See [pilot/README.md](pilot/README.md) for limitations and review scope. Pages may be configured to serve the development branch for owner testing; this is not a production launch.
