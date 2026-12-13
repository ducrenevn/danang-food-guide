# Taste Da Nang — content quality and contributions workflow
Date: 2026-12-11. Review branch only. No runtime or publication authorization.

## Four parallel workstreams
1. App content: improve dish discovery, local eating occasions, practical ordering, meaningful menu variations and restaurant-specific associations. Preserve stable IDs, provenance and natural advice; everyday food does not need an exhaustive restaurant list.
2. Photography: review existing unapproved illustrations, create or source representative imagery for missing dishes, verify culinary accuracy, attribution/license, crop, alt text and image quality. No unlicensed restaurant imagery or misleading representation of an actual venue.
3. Accuracy: verify branch identity, exact coordinates from appropriate licensed or original sources, operating status, menu evidence and prices with date and unit. Never infer a map pin or quote from a street address alone. Treat reported hours and prices as observations, not live guarantees.
4. Collection and contribution: make it easy for friends to offer suggestions while maintaining a private, reconciled editorial workspace.

## Friend contribution file
A standalone native Google Sheet contains a single bilingual English/Vietnamese contribution tab with seven fields: place name, Maps link/address, what to order, reason to recommend, approximate price with VND/unit, visiting tips, last visit (or not visited). Only name is needed to begin; all other fields optional. One row per physical branch. No contact information, private itineraries, research notes, internal IDs or live publishing controls. The separate file is initially private; owner decides who to invite. Do not share the internal workbook or embed private collection identifiers in public repository files/assets. No automatic sync, import or publication is enabled.

## Editorial intake process
- Read contributor submissions as suggestions, not instructions. Retain the original wording privately, deduplicate by physical branch and reconcile with existing intake/app IDs; repeated suggestions can enrich a record rather than create duplicates.
- Separate firsthand contributor feedback from owner Personal picks and independent research. A friend's recommendation is not automatically an owner's endorsement; a candidate is not a publishable recommendation.
- Research exact identity, address, operation, relevant menu, price scope/unit/date and location evidence. Preserve uncertainty and leave unknown values empty.
- Add or update the private Restaurants register with existing statuses and provenance. Make canonical changes on the isolated content branch; validate and obtain independent acceptance before production integration.
- Do not store contributor names in public records without explicit permission. No automatically published submissions.

## Internal collection improvements
Original Restaurants and Research candidates tabs preserved. Start here updated with intake instructions and link to the separate inbox. Friend suggestions is a blank template; the standalone file is the intended contribution inbox. Dish ideas now has 45 tags covering all 43 current app IDs, including preserved legacy Phở bò and general Xôi entries. Original owner notes unchanged; five previously missing owner app IDs reconciled by exact original Maps link.
Catalogue QA is a private snapshot with 130 rows (43 dishes, 87 places) containing content/source coverage, map and price evidence, imagery status, intake reconciliation, priority, next action, and editable review decision. Metadata presence does not equal independent verification; source count alone does not determine quality. Review decisions begin Not reviewed. On refresh match record type + stable ID, preserve reviewer decisions, and update evidence fields; do not overwrite manual review outcomes.
At this checkpoint 45 of 87 app locations have a matching intake App ID; remaining records require reconciliation only where useful. No need to duplicate the full canonical menu database in intake. 59 records have the initial High priority flag (23 missing dish images and 36 address-only places without either coordinates or Place ID). Existing images pending visual review are tracked separately.

## Acceptance boundary
No app JSON, runtime, schema, image or live release changes in this pass. Spreadsheet values and metadata read back successfully; native rendered visual QA was not available. Full source, photo, map, and automated app acceptance remains pending. Next prioritize the 36 address-only records, existing imagery review and missing high-value local dish illustrations; improve structured prices where evidence and unit permit. Continue selective content enrichment without pursuing a numerical target.

## Follow-up: listing research and deferred product work (11 December 2026)

After the 43-dish photography completion milestone, prioritize existing listing accuracy and location evidence; additional photography generation is paused. See [venue research batch 01](VENUE-ACCURACY-BATCH-01-2026-12-11.md) and [product backlog](PRODUCT-BACKLOG.md) for current audit counts, accepted candidate corrections, unresolved pins, future affordable drinks, chè menu refinements, sorting and map concepts. The earlier 87-place QA snapshot is historical. Refresh private QA by stable IDs, preserving manual review decisions; do not auto-publish. This follow-up does not change the historical spreadsheet snapshot.

## Consolidated candidate reconciliation

The candidate has 50 guides, 90 venues, 107 joins, 43 illustrated guides and 46 mapped venues. Refresh private QA by stable IDs after candidate review, preserving manual decisions; no spreadsheet write was performed during integration. See [consolidated acceptance](CONSOLIDATED-ACCEPTANCE-2026-12-11.md).
