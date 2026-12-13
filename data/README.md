# Catalogue data provenance and licences

The catalogue files are public. See [data contract](../docs/DATA-CONTRACT.md) for editorial evidence and privacy.

## Current coverage

As of 2026-12-13: 90 physical places, 38 with coordinates and 52 address-only. All 38 coordinate records are sourced from OpenStreetMap (37 distinct feature URLs; East West and The Roof share one building feature). Each stores the individual feature URL and check date in `coordinateSource`.

## Coordinate policy

- Do not infer a pin by reverse-geocoding an existing point, a listing map link, a brand centroid or a map embed.
- Do not republish coordinates extracted from Google Maps or from operator, tourism or editorial pages whose reuse basis is unclear.
- Accept an OSM coordinate only after a venue-specific search for the named branch and address, confirmation of the individual OSM node or way, and comparison with listing or operator address evidence. Independently measured GPS or other independently supplied coordinates with documented reuse rights may also be accepted; assess mixed-data obligations before introducing another coordinate source.
- Label building, entrance, market-area and rooftop pins in `coordinateSource.note`. These pins locate arrival at the building or area, not a particular table or stall.
- If no defensible independent source exists, omit `coordinates` and `coordinateSource`. Keep the restaurant, address, listing sources and Directions. A missing pin is not a reason to delete or retire a venue.

## OpenStreetMap venue coordinates

Some venue positions and associated OSM feature metadata in `places.json` come from **© OpenStreetMap contributors**. OSM-derived data is available under the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/); see [OpenStreetMap copyright and attribution](https://www.openstreetmap.org/copyright).

The OSM-derived coordinate records can be retrieved directly from the public `places.json`: select records whose `coordinateSource.url` is an individual OpenStreetMap node or way URL, retaining `id`, `coordinates` and `coordinateSource`. The consolidated catalogue has 38 such records: 26 retained from earlier location work and 12 accepted in the 2026-12-13 legacy provenance review. Research evidence, including the earlier withheld candidates, is preserved in [venue location research](../docs/VENUE-LOCATION-RESEARCH-2026-12-11.md). The 20 legacy dispositions and eight withheld pins are recorded in [legacy venue provenance review](../docs/LEGACY-VENUE-PROVENANCE-2026-12-13.md). No bulk map extract is committed. The map credits venue data independently of tile attribution.

**Cumulative selection and reuse basis:** the selection is non-systematic and qualitative. Each feature was found by a venue-specific name/address search, reviewed individually, and stored only after identity and address evidence were compared. No bulk OSM extract is retained in the repository. Nominatim and Overpass were used for candidate discovery; raw responses were kept outside the repository and are not republished. The OSMF [substantial guideline](https://osmfoundation.org/wiki/Licence/Community_Guidelines/Substantial_-_Guideline) treats fewer than 100 features as insubstantial; the published selection contains 38 venue records referencing 37 distinct features. Repeated extractions are considered cumulatively; the count of retained features does not establish the size or licensing treatment of all discovery queries. We retain attribution and make the identifiable OSM-derived coordinate subset available under ODbL rather than relying on a numerical exemption.

**Attribution:** keep the visible map attribution "© OpenStreetMap contributors" whenever the coordinate subset or a derived map is reused. The [OSMF attribution guidelines](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines) apply.

**ODbL scope:** the ODbL applies to OSM data and any derivative database as applicable. This notice does not assert that independently sourced records or unrelated code/content are ODbL-licensed. For this release the independently curated venue list supplies the editorial properties and all stored coordinate geometry is OSM-derived; no other-source geometry is combined with OSM geometry in the active catalogue. This is the working basis for treating the coordinate subset and the independently sourced editorial properties as separate data types under the collective-database guidance. The identifiable OSM-derived subset is available under ODbL; this is a documented scope assessment, not a blanket legal clearance of historic data or a claim that every conceivable mixed dataset is independent. See the [collective database guidance](https://osmfoundation.org/wiki/Licence/Community_Guidelines/Collective_Database_Guideline_Guideline). No general open-source licence for unrelated original code or content is granted here. Reassess scope and cumulative extraction when adding new coordinate sources, systematically expanding the selection or combining additional OSM-derived properties. Preserve attribution and make any applicable derivative data available under ODbL.

## Other sources

- Operator, tourism and MICHELIN pages are used to confirm a restaurant's identity, address and listing details. Their map links, embedded map variables and coordinates are not republished as coordinate provenance.
- No Google Maps coordinates were scraped, extracted or bulk-republished, and no paid Google API was used. Google Platform API extraction/redistribution rules and consumer Maps terms are distinct; the [Google Maps consumer terms](https://www.google.com/help/terms_maps/) apply to ordinary directions links. Existing `googlePlaceId` values and `mapsUrl` links remain directions aids only. Directions use the place name and address and, where present, the Google Place ID. A directions link is not permission to republish restricted third-party data.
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
