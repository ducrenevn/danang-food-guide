# Venue coordinate data and licensing

`data/places.json` is the canonical venue catalogue. Coordinates are optional. A record may have `coordinates` and `coordinateSource`, or no coordinate fields at all. Address-only records remain complete restaurant records with their address, listing sources and Directions.

## Current coverage

As of 2026-12-13: 90 physical places, 38 with coordinates and 52 address-only. All 38 coordinate records are independently sourced from OpenStreetMap features. Each stores the individual feature URL and check date in `coordinateSource`.

## Coordinate policy

- Do not infer a pin by reverse-geocoding an existing point, a listing map link, a brand centroid or a map embed.
- Do not republish coordinates extracted from Google Maps or from operator, tourism or editorial pages whose reuse basis is unclear.
- Accept a coordinate only after a venue-specific search for the named branch and address, confirmation of the individual OSM node or way, and comparison with listing or operator address evidence.
- Label building, entrance, market-area and rooftop pins in `coordinateSource.note`. These pins locate arrival at the building or area, not a particular table or stall.
- If no defensible independent source exists, omit `coordinates` and `coordinateSource`. Keep the restaurant, address, listing sources and Directions. A missing pin is not a reason to delete or retire a venue.

## OpenStreetMap reuse and attribution

The OSM-derived coordinate fields and feature metadata are derived from OpenStreetMap, © OpenStreetMap contributors, and are made available under the Open Database License (ODbL) 1.0:

- https://www.openstreetmap.org/copyright
- https://opendatacommons.org/licenses/odbl/1-0/

Keep the visible map attribution "© OpenStreetMap contributors" whenever the coordinate subset or a derived map is reused.

**Cumulative selection:** 38 OSM features. Twenty-six were retained from the earlier location work and twelve were accepted in the 2026-12-13 legacy provenance review. Each record stores its individual feature URL in `coordinateSource.url` and the review date in `coordinateSource.checkedAt`.

**Reuse basis:** the selection is non-systematic and qualitative. Each feature was found by a venue-specific name/address search, reviewed individually, and stored only after identity and address evidence were compared. No bulk OSM extract is retained in the repository. Nominatim and Overpass were used for candidate discovery; raw responses were kept outside the repository and are not republished. The OSMF [substantial guideline](https://osmfoundation.org/wiki/Licence/Community_Guidelines/Substantial_-_Guideline) treats fewer than 100 features as insubstantial; the cumulative 38-feature selection is below that threshold, and the qualitative, non-systematic method is documented here rather than assumed. The identifiable OSM-derived subset is available under ODbL. The rest of the catalogue is a collective database with separate editorial content, following the [collective database guidance](https://osmfoundation.org/wiki/Licence/Community_Guidelines/Collective_Database_Guideline_Guideline); no general open-source licence for unrelated original code or content is granted here. Keep the [attribution guidelines](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines) satisfied when reusing the subset.

## Other sources

- Operator, tourism and MICHELIN pages are used to confirm a restaurant's identity, address and listing details. Their map links, embedded map variables and coordinates are not republished as coordinate provenance.
- No Google Maps coordinates were scraped, extracted or bulk-republished, and no paid Google API was used. Google Platform API extraction/redistribution rules and consumer Maps terms are distinct; the [Google Maps consumer terms](https://www.google.com/help/terms_maps/) apply to ordinary directions links. Existing `googlePlaceId` values and `mapsUrl` links remain directions aids only. Directions use the place name and address and, where present, the Google Place ID.
- The five owner-supplied Google links from the original intake were reviewed. Where an independent OSM feature matched the branch, the OSM feature replaced the owner pin; otherwise the coordinates were withheld.

## Legacy provenance review

The 2026-12-13 review resolved all 20 legacy coordinate records: 12 were replaced with independently verified OSM features and 8 were withheld because no acceptable independent source was found. The per-record evidence and dispositions are in [docs/LEGACY-VENUE-PROVENANCE-2026-12-13.md](../docs/LEGACY-VENUE-PROVENANCE-2026-12-13.md).

## Validation

From the repository root:

```powershell
uv run --python 3.12 python scripts/validate.py
uv run --python 3.12 python scripts/test_validate.py
node scripts/build.mjs
npx playwright test
```
