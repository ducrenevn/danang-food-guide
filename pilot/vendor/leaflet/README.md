# Leaflet 1.9.4

Self-hosted upstream Leaflet 1.9.4 distribution, fetched from the npm package through unpkg on 2026-12-10. Keeping this small map dependency local lets the curated pins, hotel placement and list fallback initialize without a JavaScript CDN.

- Upstream: https://leafletjs.com/download.html
- Package source: https://unpkg.com/leaflet@1.9.4/dist/
- License: BSD-2-Clause, preserved in `LICENSE`.
- `leaflet.js` SHA-256 (base64): `20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=`
- `leaflet.css` SHA-256 (base64): `p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=`

These match the upstream download page's integrity hashes. CSS image assets are unchanged. Map tiles and the optional vector renderer still need a network connection. There is no tile prefetch or offline cache.
