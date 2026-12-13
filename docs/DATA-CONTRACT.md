# Data contract v0.3 — culinary architecture proposal implementation

For product/editorial intent and reviewer criteria, see [Product principles](PRODUCT-PRINCIPLES.md). This file defines the implementation contract.

Canonical enums: `data/taxonomy.json`. UTF-8 NFC; ASCII slug IDs unique within each entity array. Omitted fields mean unknown; do not invent values. This additive contract retains existing IDs, JSON files, sources, routes and browser storage keys.

## Entities

- **dishes:** required id, name, englishName, description, type, region, mealTimes[], status. Optional tip, aliases[] (family-level equivalent names only), drinkKind (`coffee` or `everyday`; drink dishes only; `everyday` powers the Discover "Everyday drinks" category), sources[], verifiedAt, image. Keep an established ID when a dish title is broadened; general menu variations belong in dish guidance, not as automatic venue associations.
- **places:** one record per physical branch. Required id, name, kind, description, area, status, recommendationType, mealTimes[]. Cuisine required for food, experienceType required for experience; neither is required for drinks. Optional nameLang (vi/en/ko/ja/zh/th), aliases[], address, coordinates {lat,lng}, coordinateSource {url,checkedAt,note}, googlePlaceId, mapsUrl, delivery [{platform,url,checkedAt}], deliverySearchName, priceVnd {min,max,unit}, priceEstimateVnd, openingHours, mealTimesBasis, orderNote, practicalNote, allergyNote, ownerFavourite, brandGroup, sources[], verifiedAt, image. Verified places require an address. Coordinates are optional, require a separate source, and must be within broad review bounds (15.5–16.4 N, 107.7–109.0 E). A bounds check is not pin verification. A corroborated building/entrance location may serve an upstairs or indoor tenant when the building and tenant address are established; explain floor/unit and precision in coordinateSource.note and practicalNote. A mall centroid alone is insufficient. Co-located venues retain separate IDs and exact coordinates; the map preview offers other eligible venues at that position. OSM-derived positions retain individual feature URLs and dates, visible attribution, and [data licensing documentation](../data/README.md).
- **dish-places:** dishId, placeId, optional orderNote, priceVnd, sources[], verifiedAt. Unique pairs. Food places may link to dishes. Drinks venues may link only to drink-type dishes, and need no link at all. Experiences cannot link to food. A public link requires public endpoints and sources/date. General menu terminology is not proof of branch-specific availability.
- **source:** HTTPS url, checkedAt (YYYY-MM-DD), optional note. Hosts intentionally unrestricted; no automatic opening. Delivery hosts restricted by platform taxonomy.
- **image:** relative path under images/, creator, sourceUrl (HTTPS if external; optional for original), license, attribution, alt. Verify file exists; licensing and EXIF require manual review. Existing pilot photo metadata remains indexed by dish ID; representative AI food illustrations are allowed selectively and disclosed, not evidence of a venue's actual serving. Venue media must be authentic to the exact physical branch and rights-cleared, otherwise omit it. Never use generated branded interiors, exteriors, staff, atmosphere or venue-specific servings. See docs/MEDIA-POLICY-AND-VENUE-SOURCING-2026-12-11.md.
- **priceEstimateVnd:** positive integer min/max, unit (existing owner-estimate units), basis "owner estimate", ISO asOf date. Never present owner estimates as live menu prices.

## Brand groups (optional)

```json
"brandGroup": {"id": "example-brand", "name": "Example Brand"}
```

Stable ASCII slug ID and nonempty NFC display name. All rows with that group ID must agree on name and kind. Only food/drinks concepts may be grouped. Editorially group branches of substantially equivalent concepts, not unrelated restaurants with similar names or merely common ownership. Omit when unknown. There is no separate brand entity, group route, brand-level saved item, shared status, price, coordinates or endorsement.

Each location retains its physical ID and its own evidence, eligibility, recommendationType, ownerFavourite, menu notes, address, directions and distance. Filter eligible rows by dish, area, occasion, provenance and query before grouping. One matching branch renders as an ordinary place. Group counts distinguish recommendations from physical locations. Map and Saved remain physical-location views. Distance sorting uses the closest eligible sourced location; unknown coordinates sort last, with no invented distance. The recommended order still prioritizes personal favourites and personal picks. Group membership never confers endorsement.

**Sorting.** Places, the map, dish recommendations and Discover share one Sort choice: recommended (personal picks first, then catalogue order), A–Z by display name in the Vietnamese locale, and nearest to the hotel reference when one exists (groups follow their closest eligible branch or, for A–Z, the brand name). Unknown distances sort last. No price sort exists because price units and scopes are not comparable.

## Eating occasions versus operating hours

- dish.mealTimes: typical local eating occasions (not restaurant opening hours).
- place.mealTimes: suggested visit occasions; mealTimesBasis can explain the evidence.
- discoveryNote: selective human-readable local availability patterns and street-food discovery advice.
- openingHours: reported schedule only; use source context/date and never treat it as live open-now status.

Use the existing taxonomy including late-night. Add natural discovery advice in discoveryNote rather than inventing street-food flags or compulsory restaurant associations. A dish without eligible venues may still be useful, and retains Where to eat with the recommendation-pending state. The persistent action is sufficient; only refer to specific recommendations in editorial text if eligible links exist.

## Provenance and publication

Status remains draft/verified/retired. Verified records need sources and verifiedAt. Verified places require personal or researched provenance; ownerFavourite=true requires personal provenance. Legacy convenient/explore enum values remain available for draft intake, but are editorial reasons rather than verified provenance; put reasons in description, practicalNote or branch-specific orderNote.

The browser, generated static build and standalone review share the publicCatalogue projection in pilot/core.js. Verified dishes and places are public, with one explicitly grandfathered compatibility exception: the already-published Bò né dish (ID bo-ne) may remain visible while draft. This exception is only to retain the accepted pilot; it is not approval of new culinary content. Bò né was already verified at the 11 December baseline; the compatibility exception remains in runtime. Remove it consistently from JS/Python and tests only in separately scoped cleanup after independent acceptance. Retired records and all other drafts are excluded. Joins require public endpoints and evidence. Only published dish guidance, referenced vocabulary and photo metadata are projected. Generated static assets include referenced local images only. The former ?preview=1 draft-mode description was not implemented and is not a privacy control.

**Public-repository boundary:** the repository is public, including non-release branches. No private intake content, personal travel details, hotel data, spreadsheet identifiers or confidential notes may be committed anywhere in it. A generated dist/ directory is safer than a raw source-tree deployment, but it cannot conceal already-public Git history. The existing GitHub Pages release configuration must be reviewed separately before the next content release; this branch does not modify hosting or authorize publication. Use only synthetic data for regression fixtures. Review HTML embeds the public projection and still needs internet for map tiles and directions.

Generate Maps directions using the physical place name/address and optionally googlePlaceId; no brand centroids. Delivery URLs must be checked explicitly. No scraping or bulk extraction of Google coordinates. Prefer original pins or appropriately licensed OSM data.

## Dish guidance v1

`data/dish-guides.json` remains version 1: reusable terms (slug → Vietnamese term, English translation, optional explanation), and dishes keyed by existing dish IDs. Optional facts (up to five), discoveryNote, ingredientNote, whereNote (practical advice on where to look when no venue is linked, shown in Where to eat instead of the recommendation-pending message; never a venue claim), howTo (2–6 useful steps), menu with ordered options (label + termIds), optional per-option group label, optional intro, vocabulary and translated phrases. For a grouped menu, every option has a nonempty group and there must be at least two groups; order of first appearance controls the headings. Groups are presentation metadata only: preserve term IDs, copyable labels, search and venue evidence. Simple menus omit group. Long vocabularies and phrase lists may use separate native disclosures. Sources and check dates required. Discover and Where to eat remain standard tabs; Menu guide and How to eat are conditional. Search can find general menu options on dish guides. Place search uses physical place text, aliases, brand labels and real dish associations, not the entire menu dictionary or general dish descriptions. Exact recognised family variants require branch-specific wording, which remains search relevance rather than a menu guarantee. New culinary content and photography still require independent editorial acceptance.
