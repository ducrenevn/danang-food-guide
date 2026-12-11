# Taste Da Nang — Map visual refinement request
Date: 2026-12-11. Owner feedback; architecture review only, not implementation authorization.

The owner prefers the appearance of the interactive map rendered in ChatGPT during the culinary discussion about Trần Thị Lý Bridge street food and Châu Thị Vĩnh Tế dessert shops. The reference was observed in dark mode, with Mapbox / OpenStreetMap attribution visible. This is a visual quality reference, not an assertion that the same basemap, style, provider configuration or license can be reused.

## Desired direction
- Cleaner basemap, stronger hierarchy of streets, neighbourhoods, water and landmarks; legible Vietnamese labels, particularly on a 13–14-inch screen and mobile.
- Reduce irrelevant POI clutter while retaining useful orientation cues and readable road geometry at typical exploration zoom levels.
- Compare light and dark styles; both should be deliberate and coherent with the existing guide. Avoid simply inverting raster tiles.
- Assess restaurant marker contrast, clustering/overlap behavior, selected markers, list numbering, map/list synchronization, and hotel-reference visibility as the catalogue expands.
- Preserve physical branch pins, current hotel-distance logic, routes/history, selected-pin and focus restoration, address-only fallbacks, touch and keyboard usability, and standalone/offline behavior.
- Consider food streets/markets as editorial discovery destinations without representing an area as a restaurant or inventing a venue centroid.

## Requested architecture work
Review current map implementation and tile terms. Compare a small set of suitable raster/vector styles or providers, including existing provider configuration and feasible Mapbox/OSM-based alternatives; evaluate licensing, attribution, API keys, public/static deployment, quotas/cost, privacy, caching, offline constraints, performance and accessibility. Do not assume the ChatGPT style is available. No paid service, new account, backend or deployment without authorization. Prototype comparable light and dark views on an isolated branch, at representative coastal, riverfront and central-city extents; inspect 320, 390, 768 and 1366px. Present a minimal recommended implementation and regression plan.

Context: docs/CULINARY-ARCHITECTURE-HANDOFF-2026-12-11.md; preserve the accepted four-intention architecture and separately reviewed branch grouping/drinks additions. This document authorizes no runtime changes.