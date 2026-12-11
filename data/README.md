# Catalogue data provenance and licences

The catalogue files are public. See [data contract](../docs/DATA-CONTRACT.md) for editorial evidence and privacy.

## OpenStreetMap venue coordinates

Some venue positions and associated OSM feature metadata in `places.json` come from **© OpenStreetMap contributors**. OSM-derived data is available under the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/); see [OpenStreetMap copyright and attribution](https://www.openstreetmap.org/copyright).

The OSM-derived coordinate records can be retrieved directly from the public `places.json`: select records whose `coordinateSource.url` is an individual OpenStreetMap node or way URL, retaining `id`, `coordinates` and `coordinateSource`. The consolidated candidate has 26 such records. Research evidence, including two withheld candidates, is preserved in [venue location research](../docs/VENUE-LOCATION-RESEARCH-2026-12-11.md). No bulk map extract is committed. The map credits venue data independently of tile attribution.

The ODbL applies to OSM data and any derivative database as applicable. This notice does not assert that independently sourced records or unrelated code/content are ODbL-licensed. Before production release, confirm the licensing scope for the mixed venue database, including legacy coordinate provenance and applicable share-alike obligations. A directions link is not permission to republish restricted third-party data. See [OSMF attribution guidelines](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines) and [collective database guidance](https://osmfoundation.org/wiki/Licence/Community_Guidelines/Collective_Database_Guideline_Guideline).
