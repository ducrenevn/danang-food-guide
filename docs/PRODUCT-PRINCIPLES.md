# Taste Da Nang — product principles, editorial standard and reviewer guide

**Status:** Consolidated owner-informed direction, 11 December 2026. Read this before planning, editing or reviewing content or the application. The approved direction is summarized here; specific implementation contracts remain in [DATA-CONTRACT.md](DATA-CONTRACT.md). Examples illustrate the approach, not a verified statement about every merchant. Proposed enhancements and unfinished checks below are not implementation approval.

## 1. What we are building

Taste Da Nang should feel like a knowledgeable local friend helping a visitor discover, understand, order and enjoy food in Đà Nẵng. It is a curated practical companion, not an exhaustive restaurant directory, a ratings aggregator, a delivery marketplace or a nightlife catalogue.

- Lead with the dish and the experience, then help the visitor choose a place. Also support geography-first and direct venue discovery.
- Give particular weight to local everyday food, Central Vietnamese specialties and genuine local context. Include selected international restaurants, cafés and distinctive evening/drinks experiences when they add value, not to fill categories.
- Our distinguishing value is explaining real choices on Vietnamese menus and how to order them. A photograph and a list of restaurants are not sufficient on their own.
- Prefer the most useful accurate information over numerical targets. A small reliable guide is better than a large speculative one. Missing data should remain honestly missing.
- English-first visitor explanations, with original Vietnamese names, diacritics, order terms and useful translations. Use concise natural wording, not a literal encyclopaedia or repetitive boilerplate. Never conflate a general dish description with a particular restaurant's menu.

## 2. Discovery and four dish intentions

Preserve one integrated guide with a predictable path between Discover, Places, Map and Saved. Dish detail should answer distinct visitor questions without introducing extra navigation for each new content idea:

| Intention | Purpose |
| --- | --- |
| Discover | What is it, what does it taste like, when is it enjoyed, and what should I know? Default view. |
| Menu guide | What choices will I encounter and what should I say or point to when ordering? Conditional on useful curated guidance. |
| How to eat | Practical steps, accompaniments or serving customs when genuinely helpful. Conditional. |
| Where to eat | Credible specific places when available; otherwise sourced local-discovery advice or an honest recommendation-pending state. Always available. |

Keep the persistent place-finding action and the established tab order/route behavior. Do not make every dish carry four densely populated tabs. Facts, ingredient notes, practical advice and ordering phrases should earn their space. A user should be able to move from a dish to a place and back without losing context. See [dish intentions](DISH-INTENTIONS-REVIEW.md), including the later stable-tab and disclosure decisions.

## 3. Menu guidance is a product differentiator

**Core principle (owner confirmed 11 December): let the content determine the menu structure. Individualize substantial menus around the decisions a visitor actually faces, without making simple dishes or the architecture more complex.**

- Keep short menus flat. For genuinely long or varied menus, use a few meaningful, dish-specific expandable categories in the existing Menu guide. A category is navigation, not a newly invented dish, a new product record or proof of availability.
- Group by the way people choose and order that food: protein, style, toppings, combination, serving format or dessert family as appropriate. Avoid imposing a universal protein/topping taxonomy or a separate tab for each variation.
- A short introduction can explain how to choose (e.g. beef vs chicken phở, or point-and-choose cơm tấm counter toppings). Give an uncertainty note if a special varies between shops. Don't imply every shop offers every choice.
- Preserve real Vietnamese names, translations, useful explanations, term IDs, copyable ordering text, searchability and every existing supported option when reorganizing. If correcting a factual error, document the correction separately; never silently delete an option to improve appearance.
- Keep long supporting vocabularies and phrase collections separately expandable so the main choices remain visible. Group summaries must be obvious, compact, independently expandable, and usable by touch and keyboard. Keep the existing simpler presentation where it works.
- Review group labels, order and membership with local culinary knowledge. Look for ambiguous/overlapping categories, inappropriate generalization, missing everyday choices and terms a visitor would actually see. Don't add filler groups just to make a menu symmetrical.

Current examples (not a mandatory taxonomy):

| Dish | Current editorial grouping |
| --- | --- |
| Phở | Beef (8), chicken (3), mixed beef / house specials (3). Some shops specialize in one broth; ask what the special contains. |
| Cơm tấm | Classic plates, counter choices, full combinations / specials. |
| Bún bò Huế | Meats, other toppings, mixed / special. |
| Cháo | Meat, seafood/eel, other styles. |
| Chè | Fruit/jelly, pomelo/banana, beans/sesame, mixed desserts. |

At the recorded baseline, 52 options were retained across these five menus (14 + 15 + 8 + 8 + 7). These counts are a regression reference, not a content quota. The current implementation uses optional menu.intro and option.group metadata under guidance v1, with all options grouped and at least two distinct groups if grouping is enabled. Long vocabulary (>6 terms) and phrase (>3) sections currently use disclosures. Those thresholds and collapsed defaults are implementation choices, not universal culinary rules. See [menu organization](MENU-GUIDE-ORGANIZATION-2026-12-11.md) and [data contract](DATA-CONTRACT.md).

## 4. Authentic local discovery and time

Everyday food is often best discovered in a neighbourhood shop, stall or market. A dish may be useful even without an eligible recommendation; one excellent specific suggestion may be enough. Add natural, selective advice on where and when to look, especially for foods commonly available at certain times (e.g. local evening hủ tiếu). Do not turn ordinary food into a compulsory destination restaurant. Broader coverage can be useful for distinctive specialties, seafood and destination dining. Prefer a credible association where practical, never manufacture one to meet a quota.

Separate four meanings: typical local dish eating occasions; likely local availability; suggested occasion for visiting a venue; actual reported branch opening schedule. Meal tags are not operating hours, nor live open-now guarantees. Local availability observations are contextual, not universal. Use existing discoveryNote and mealTimes fields first. Do not add a street-food taxonomy or separate tab solely for an editorial sentence. Food streets and markets may merit contextual guidance without an invented venue or centroid.

## 5. Restaurants, branches and drinks

A physical branch is the fundamental place record. Where equivalent branded concepts have several branches, group them for discovery, not for identity or evidence. Optional brandGroup metadata is enough for the current model. Group only substantively equivalent concepts; a similar name or common owner is not sufficient.

- Filter eligible physical locations before grouping. A single matching branch behaves as an ordinary place. Group counts reflect eligible branches, not the entire brand footprint. Closest eligible mapped branch may help a visitor choose when a hotel is set.
- Each branch retains its independent ID, address, pin, directions, hours, prices, menu evidence, eligibility, saved item and recommendation provenance. No inherited endorsement, coordinates, menus or prices. Map and Saved stay branch-specific. Do not treat a brand centroid as a location.
- Distinguish personal picks, researched suggestions, and unaccepted candidates. A contributor or owner suggesting a place for research does not by itself establish personal endorsement or independent verification. Editorial reasons (convenient, worth a trip, explore locally) are different from evidence provenance.
- Selected drinks-led venues may be useful without any dish association; do not fabricate a food link. Use drinks kind and real drink associations only where supported. Preserve coffee and food discovery; do not build a generic bar directory.
- General dish guidance belongs in dish search; merchant search should match branch names, aliases, brand labels, real associations and branch-specific evidence, not the entire general menu dictionary. Recognized family variants require branch-specific wording to influence merchant results and still do not guarantee availability.

See [architecture implementation](CULINARY-ARCHITECTURE-IMPLEMENTATION-2026-12-11.md) and the [data contract](DATA-CONTRACT.md).

## 6. Imagery: representative dishes, authentic venues

The purpose of an image is to aid recognition and choice, not to simulate evidence.

- Prefer suitable rights-cleared authentic dish photos when available. Selectively use representative AI food illustrations when useful, recognizable and locally accurate. Clearly disclose AI origin, provide accurate alt text, and review composition, ingredients, serving style, cropping and responsive performance. An illustration is not a photo of a particular serving.
- No AI-generated venue photographs: no fabricated facade, interior, atmosphere, staff, branded plating or restaurant-specific signature serving. This applies to small unbranded stalls as well as recognizable branded restaurants.
- Use authentic exact-branch photos/video with a verified permission or licence, or use a good text-only card/detail. A representative dish image must not be recycled as a restaurant image or imply that a place serves the depicted meal. Links to independent dish guides may lead to disclosed dish imagery.
- A photo on Facebook, Instagram, Maps, a review site or an official restaurant website is a research lead, not permission to republish. Obtain creator/rights and branch identity, review actual pixels, age, privacy and any attribution obligations. Record asset provenance and approval separately. Prioritize distinctive places where authentic media helps someone choose; do not delay useful ordinary food coverage just because media is missing.
- Missing or failed images must leave content usable. No generated generic venue fallback, unlabeled placeholder posing as a photo, or photography quota.

See [media policy and acquisition leads](MEDIA-POLICY-AND-VENUE-SOURCING-2026-12-11.md), [photo manifest](PHOTO-MANIFEST.json) and [photography quality pass](PHOTOGRAPHY-QUALITY-PASS-01-2026-12-11.md). This supersedes the associated-dish fallback described in the older modal-hero review.

## 7. Accuracy, provenance and pricing

Treat source presence, research status, independent acceptance, owner preference and image approval as different things. A checked URL is not proof of all claims on a record. Use relevant source context and check dates; prefer firsthand evidence, official menus and corroborated local sources as appropriate. Check precise branch identity, address, operation, relevant actual dish availability, coordinate evidence, prices and translations. Preserve uncertainty, omit unverified values, and never invent data to satisfy a schema.

- Dish-place links are factual branch-level recommendations, not inferred from cuisine, dish variants, general terms or other branches. One physical branch per record; deduplicate using evidence.
- A sourced address is not a verified pin. Verify coordinates independently, including correct branch, location and appropriate source/rights; a geographic bounds check is not enough. An address-only listing remains useful in list/directions and must not get an invented marker.
- Use VND, scope, unit, date and qualifiers for price information. Distinguish owner estimates, exact reported menu amounts and typical local ranges; no live-price guarantee or unsupported conversion for shared food. Typical dish ranges and richer price context remain a proposal where the present contract does not support them. Do not put researched estimates into owner-estimate-only fields.
- Ingredients and how-to-eat guidance should be practical but not promise allergy safety or uniform preparation. Check Vietnamese text/diacritics and English explanations, including copyable ordering phrases.
- Draft/retired material stays out of the public application projection; the Git repository itself is public and never a privacy boundary. The current narrow legacy Bò né draft exception is documented in the contract; do not extend it.

See [pricing and ordering](CULINARY-PRICING-AND-ORDERING-2026-12-11.md), [restaurant research](RESTAURANT-RESEARCH.md) and [data contract](DATA-CONTRACT.md).

## 8. Visual and interaction concepts

Calm, compact, editorial design: mobile-first without wasting space on a 13–14-inch laptop. Photo-led discovery and quick category controls, contextual detail when requested, plain recognizable navigation. Avoid promotional ecommerce patterns, fake ratings, gratuitous controls and competing repeated labels. Preserve useful content before decoration.

- Align grid image and title tops; keep equal outer card heights within a row, and let copy expand naturally rather than fixed-height truncation. Stable image frames and useful text on failures. Don't force every row to the same height.
- Balanced detail hero: dish image and short context together on desktop, stack at phone widths; venue details are text-only unless authentic media is ready. Concise source/credit disclosure with accessible controls; avoid duplicating labels in multiple places.
- Keep coherent detail/back/close behavior and persistent useful actions. No stacked modal journeys or unnecessary new routes. Preserve focus and state across search, filters, details and map. On the map, keep one closed/compact/expanded place-sheet flow; preserve viewport and selection, with equivalent list/keyboard interaction and fallback when map rendering fails.
- Map design should orient a visitor, not overwhelm them with unrelated POIs. Distinct physical branch pins, readable labels, list synchronization and visible attribution. The visitor-experience branch implements a calmer light map; dark styling remains a future option, not a provider mandate. Shared building pins must allow independent venue selection.
- Test actual mobile and desktop widths (including 320, 390, 768 and 1366 px), text wrapping, touch/keyboard, focus/Escape/Back, image failure, map failure, scroll, safe-area and reduced-motion behavior. Check that long menus and grouped branches reduce effort rather than hide essentials.

See [UX direction](UX-DIRECTION.md), [card alignment](CARD-GRID-ALIGNMENT.md), [modal hero](MODAL-HERO-REVIEW.md) (older venue-image fallback superseded), [map visual refinement request](MAP-VISUAL-REFINEMENT-HANDOFF-2026-12-11.md) and [runtime guide](../pilot/README.md).

## 9. Privacy, personal orientation and contributions

Hotel and saved shortlist are optional browser-local features. Explicit user action before geolocation; no automatic requests, account, analytics or backend. Hotel reference is not live location. Distances are sourced straight-line estimates, not routes or travel times; unknown positions remain unknown. No hotel name/coordinates in public records, share links or copied shortlists. External maps/directions receive normal requests when used. Keep map attribution and licensing visible.

Maintain a private editorial intake and an easy separate bilingual friend-suggestion sheet. One row per physical branch; low effort to contribute (name sufficient to start), optional address/Maps link, order advice, reason, approximate price/unit, tips and last visit. Treat suggestions as candidates, reconcile stable IDs, research evidence, and review before inclusion. No auto-sync or auto-publish. No contributor names without permission, private notes, personal itineraries, spreadsheet IDs or confidential information in public Git (including branches), public JSON, build assets or review exports. Optional photo leads can be considered with rights/permission, not automatic import.

Track content, photography, accuracy and collection/contributions as parallel workstreams. Reconcile review records by stable ID; preserve manual decisions on refresh. See [content quality and contributions](CULINARY-CONTENT-QUALITY-AND-CONTRIBUTIONS.md).

## 10. Architecture and release approach

**Editorial change first; structural change only when needed.** Reuse current fields, stable IDs, routes, browser storage and existing UI patterns. Prefer small optional, backward-compatible additions over new entities, rigid global taxonomies, duplicated datasets or extra services. A shared public catalogue projection serves browser, static build and standalone review. Keep validators and tests aligned with the contract; use synthetic fixtures, not private intake. Avoid new accounts, paid providers, infrastructure or a wider redesign without an actual requirement and approval.

The working edition is now the integrated release branch, not a permanent collection of disconnected prototypes. Use incremental commits, focused branches where useful, independent review at meaningful checkpoints, a verified rollback point for actual releases, and evidence of data checks, build, browser and hosted behavior. Earlier owner authorization to release the integrated catalogue was for that work, not blanket authorization for all future publication or infrastructure changes. CI success, editorial acceptance, owner approval and hosted verification are distinct. A documentation change alone must not be represented as a runtime deployment.

## 11. Reviewer checklist (review method, not additional feature requirements)

| Area | Look for / challenge |
| --- | --- |
| Product value | Does this make finding, understanding or ordering food easier? Is it curated rather than merely larger? Can a visitor use it without knowing a restaurant? |
| Menus | Meaningful dish-specific groups; no missing/duplicated options or misleading group labels; easy ordering, search, translation and copy; short guides stay simple. |
| Culinary/editorial | Correct local terminology, preparation and eating occasions; credible practical advice; no invented links, claims or universal hours; useful and concise translation. |
| Venues | Exact branch, independent evidence, provenance, identity, address, grouping and eligibility; no false inheritance; drinks discovery works without artificial joins. |
| Price/map | Correct scope/unit/date, no invented prices or pins, unknown data honest, no open-now/route-time claim; directions and fallback work. |
| Media | Food illustration accurate and disclosed, no generated restaurant imagery; branch-specific rights checked; missing photos do not degrade usefulness. |
| Interaction | Compact phone/laptop, stable cards, simple navigation, correct Back/Escape/focus and keyboard/touch; map and long menus remain usable. |
| Privacy/data | No private intake or hotel details; explicit location request; source-backed projection and stable identifiers; preserve editorial review decisions. |
| Delivery | Small diff, no unnecessary infrastructure, compatible behavior, appropriate data/unit/browser/visual checks, rollback and deployment status reported accurately. |

Reviewers should actively identify missed cases and contradictory earlier notes, not merely check implementation against a ticket. For each material finding record location/record ID, violated principle, evidence, visitor impact, severity and the smallest viable correction; distinguish a defect from a new suggestion. Where a principle has a genuine exception, explain why, record the decision and update the relevant contract or editorial standard. Don't rewrite the accepted approach silently.

## 12. Baseline and open work (snapshot, not a target)

Baseline inspected: release branch feat/guide-foundation at 442c5c3dc26d829a5c030fa910c07e8021c88bdc (selective menu organization). The source catalogue has 43 dishes, 90 physical venues (including three drinks venues), 107 dish-place associations and 20 coordinate-bearing place records. Coordinate coverage is a reason to prioritize location research, not to invent missing pins. Prior reports record 20 dish illustrations (four owner-approved, 16 preview-reviewed/pending final approval) and 23 missing. The identified venue photo leads are not acquired rights-cleared assets. The source Bò né record is now verified, while the narrow old draft compatibility exception remains in runtime; review its eventual removal separately.

Open work: independent culinary and translation acceptance, image full-resolution/crop and approval, missing selectively prioritized dish images, authentic media permissions, branch/pin verification and operating evidence, price presentation proposal, and map visual/provider evaluation. Bar Đồ Yêu was previously flagged for direct operator confirmation. No new paid service or architecture change is implied. At the final documentation check, the latest menu commit's push [CI run 48716652155](https://github.com/ducrenevn/danang-food-guide/actions/runs/48716652155) had completed successfully. This is commit-specific automated evidence, not a claim of independent editorial or hosted acceptance. Hosting/browser acceptance of that exact commit was not reverified in this documentation pass.

### Consolidated acceptance candidate — 11 December 2026

The earlier baseline above is historical. The combined candidate contains 50 guides, 90 physical venues, 107 associations, 46 sourced positions, 43 existing dish illustrations (four owner-approved), and seven neutral drink fallbacks. It integrates everyday drinks, expanded chè, sorting and revised map style. No restaurant imagery is added; map previews follow the same text-only rule. See [consolidated acceptance](CONSOLIDATED-ACCEPTANCE-2026-12-11.md) for withheld pins, evidence, validation gates and outstanding editorial work.

## Reading order

1. This document (why and review principles).
2. [Data contract](DATA-CONTRACT.md) and [menu organization](MENU-GUIDE-ORGANIZATION-2026-12-11.md) (how the current content model works).
3. [Media policy](MEDIA-POLICY-AND-VENUE-SOURCING-2026-12-11.md), [content quality and contributions](CULINARY-CONTENT-QUALITY-AND-CONTRIBUTIONS.md), [pricing and ordering](CULINARY-PRICING-AND-ORDERING-2026-12-11.md) (editorial workflow).
4. [Architecture implementation](CULINARY-ARCHITECTURE-IMPLEMENTATION-2026-12-11.md), [dish intentions](DISH-INTENTIONS-REVIEW.md), [UX direction](UX-DIRECTION.md), [runtime guide](../pilot/README.md) (implementation and history).
5. [Map refinement request](MAP-VISUAL-REFINEMENT-HANDOFF-2026-12-11.md) and other dated handoffs (open proposals or point-in-time history, not blanket authorization).

When dated reports conflict, follow the latest accepted product decisions and the current contract; verify actual runtime behavior separately. Preserve historical evidence and add explicit supersession notes rather than erasing history.


## Editorial scale addendum — 14 December 2026 (candidate)

The recommended Discover order is curated catalogue order, not chronological import order. Prioritise defining regional foods and familiar staples, then everyday meals, snacks, desserts and drinks; selected international dishes remain immediately discoverable through their category or search. Region describes defining culinary association (and drives Local essentials), not a universal claim about birthplace. Use an Origin fact only when evidence warrants it; otherwise use Tradition or Local style. Dish occasions are useful overlapping tags, not mutually exclusive categories or venue hours. Research-only queues may separate source-supported dish targets from unconfirmed secondary associations; neither is a public dish-place join. Preserve branch identity and visitor area distinctions while administrative wards change. See the [quality pass](CULINARY-QUALITY-PASS-02-2026-12-14.md).
