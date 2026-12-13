# Taste Da Nang — Culinary → Architecture handoff
Date: 2026-12-11. Status: editorial direction accepted; architecture proposals for review, not implementation authorization.

## Context and scope
Accepted application baseline: feat/guide-foundation at bf0195b051760a2ecdf3a677c47c3ca4134fa621. Content Batch 01 is isolated on content/culinary-batch-01-20261211 (data and audit checkpoint 9fd7dfb6028ca40491516484233387bf828391d9). Read docs/DATA-CONTRACT.md, docs/DISH-INTENTIONS-REVIEW.md and docs/CULINARY-CONTENT-BATCH-01.md before deciding changes. Do not interpret this handoff as approval of that batch for live publication.

The guide is a local friend's curated food guide, not an exhaustive directory. Subsequent owner input clarifies three needs: ordinary street food should remain easy to discover independently; recommendations should reflect local eating occasions; multiple branches of the same restaurant brand should not overwhelm discovery. Selected distinctive bars may also belong in the guide. The existing four-intention dish architecture remains accepted.

## 1. Everyday food and contextual discovery notes
Owner direction: for ordinary dishes it is fine to eat at a neighbourhood street stall; one useful specific recommendation may be enough. Add natural, selective advice on where/when to look, and when appropriate a transition such as "But if you're looking for a specific spot, check our recommendations."
Example (owner local observation, not a universal opening-hours claim): Hủ tiếu is often an evening meal in Đà Nẵng. Suggested copy: "A great casual evening meal. Look for neighbourhood hủ tiếu shops later in the day. If you want a specific spot, see Where to eat." Include Hủ tiếu in the next culinary research backlog.
Use existing discoveryNote/tip and mealTimes where sufficient; do not add a repetitive disclaimer, mandatory new field, extra tab or filter solely for this note. Assess whether a small contextual action linking to the existing Where to eat tab is useful, without duplicating the persistent action. Only point toward a specific recommendation when an eligible association exists. Preserve an honest recommendation-pending state when none exists.
Editorial preference remains to obtain at least one credible restaurant association before publishing a new dish where practical; do not manufacture a recommendation merely to meet a quota. More coverage for distinctive regional specialties, seafood or destination dining; lighter coverage for ubiquitous everyday food. This qualifies, rather than discards, the earlier batch target of coverage for every dish.

## 2. Time of day semantics
Distinguish:
- Typical local eating occasions (dish.mealTimes; existing enums breakfast/brunch/lunch/snack/dinner/late-night).
- When a visitor is likely to find the dish at local shops/stalls (optional human-readable contextual advice; regional variation and uncertainty).
- Suggested venue meal occasions (place.mealTimes and mealTimesBasis where already used).
- Actual branch opening hours (place.openingHours and evidence; may vary by day or change).
Avoid equating meal-time tags with live open-now status. Hủ tiếu in Đà Nẵng is the motivating example: dinner should be represented when supported, without asserting all hủ tiếu shops are evening-only. Bò né commonly suits breakfast; do not generalize one merchant's hours to the whole dish. Start with existing data fields; propose extensions only if a real filtering or display requirement cannot be met.

## 3. Restaurant brands and physical branches
The existing contract models physical places, with per-place IDs, address, coordinates, sources, status, recommendationType and dish-place links. This is a sound basis; preserve branch-level identity, provenance, menu differences, map pins, directions, hotel distance and independent publication eligibility.
Research examples: Yen Yakiniku (4 identified locations), Thai Market (5), Bếp Của Ngoại (4), Kin Kin Thai (3), Poc Poc (3). These counts are research intake, not verified public branches. Owner confirmed restaurant identities, not that every branch is personally recommended. Never inherit personal-pick or operating status from another branch.
Architecture question: should there be optional stable brand/group ID and display label, or a separate small brand entity? Assess minimal backward-compatible structure, validator, static/offline build, migration and UX. Desired behavior: one coherent recommendation grouping where branches are substantially equivalent, expandable branch choices, convenient closest eligible branch when a hotel is set, distinct branch pins on the map, independent address/directions/menu/service/price/status. Ungrouped places remain unchanged. Never collapse materially different restaurants or deduplicate solely on matching names. Branch-specific ordering notes and source evidence remain authoritative.
Avoid publishing private collection contents or owner travel context in static JSON. No source spreadsheet link is needed in the public repository.

## 4. Selected international dining and evening drinks
Owner suggestions broaden coverage beyond street food: Japanese yakiniku, Chinese/dim sum, Thai, Vietnamese family-style dining, and distinctive cocktail bars. International dining remains secondary to local discovery.
Bar Đồ Yêu is a candidate for a small curated evening/drinks offering. ON! Cocktail Bar's former Bạch Đằng location is on hold; do not show it as open or invent a new location. A separate weekly watch has been established outside the app.
Architecture question: whether a bar is a food place, a drinks venue, or an experience. Current taxonomy supports dish type drink, food/experience place kinds, experienceTypes massage/wellness/activity, and mealTimes late-night. Assess whether these suffice or a narrowly scoped additional classification is needed. Do not force bars to attach to an artificial dish or merge them with unrelated activities; do not build a generic nightlife directory. A section, filter, or simple existing discovery treatment is an option, not an approved design.

## 5. Recommendation semantics
Distinguish editorial reasons for visiting (worth a special trip, convenient/reliable nearby option, explore locally) from evidence provenance (personal vs researched vs candidate). These are not mutually exclusive. Existing recommendationTypes includes personal/researched/convenient/explore; evaluate whether it conflates provenance with purpose before introducing more labels. Do not change current accepted personal picks or existing enum semantics without a migration plan. Owner-suggested intake is not automatically a personal pick.
The collection can include current restaurant research and owner observations; preserve one row per physical branch and do not publish candidates. Research travel guides, local sources, merchant menus and practical street-food cues, without assuming Michelin coverage is comprehensive.

## Requested architecture review
1. Check the actual runtime and validators against the existing contract; identify which requirements already work through content alone.
2. Recommend the smallest coherent change set, with alternatives and tradeoffs, especially grouping/branch behavior and evening drinks. Explicitly distinguish architecture recommendations from ordinary editorial work.
3. Produce a proposed data contract and migration/acceptance plan only where needed; keep stable IDs, existing maps, sources, saved hotel behavior, filters, history, responsive/offline behavior, and four dish intentions intact.
4. Specify tests: group/un-grouped behavior, nearest branch ordering with and without a hotel, independent branch publication status and missing coordinates, distinct branch directions and dish associations, no misleading opening status, conditional contextual note/action, drinks discoverability without forced food joins, migration and backward compatibility.
5. Return an architecture decision/handoff to culinary and development control rooms before runtime changes. No live merge, publication, new schema, or UI changes authorized by this document.

## Culinary continues independently
Keep research moving using existing JSON contracts and the existing private restaurant intake. Next priorities: Central Vietnamese specialties and everyday meals including Hủ tiếu, branch evidence, chicken phở, and rice dishes. Use natural selective notes and local meal-time tags now; defer any structural additions pending review. Record source evidence and distinguish owner feedback, pending research, and verified recommendations.
