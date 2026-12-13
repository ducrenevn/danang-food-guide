# Visitor experience improvements — drinks, chè, sorting and map

Date: 2026-12-11. Branch `feat/visitor-experience-improvements`, based on the release branch `feat/guide-foundation` at f73b918 (PR #11 merged). This work deliberately does not touch `data/places.json`, `data/dish-places.json` or any existing restaurant association, so it can be reconciled with the venue-research branch. The principles are in [PRODUCT-PRINCIPLES.md](PRODUCT-PRINCIPLES.md) (PR #10 until merged) and the backlog items in `PRODUCT-BACKLOG.md` (PR #13). Independent culinary acceptance of the new content is still pending; nothing here is a release approval.

The four areas are separate commits so each can be reviewed, integrated or reverted on its own.

## 1. Everyday drinks (commit "Add seven everyday drink guides")

Seven new independent dish records of type `drink`, each with a guide, vocabulary and copyable phrases. Discover has an **Everyday drinks** category and Help me choose has **Something refreshing**. The existing **Coffee & drinks** category still lists every drink.

| Guide | Menu options (not separate records) | Why an independent guide |
| --- | --- | --- |
| Nước mía | plain, tắc, chanh | A distinct street-side habit; hygiene, freshness and ice advice. |
| Nước ép | cam, thơm/dứa, ổi, dưa hấu, cà rốt | Fruit is a choice inside one guide. Distinguishes light pressed juice from sinh tố. |
| Nước dừa | dừa tươi, nước dừa, cơm dừa | Whole coconut vs glass vs flesh; not coconut milk or coconut coffee. |
| Sinh tố | bơ, xoài, mít, sa pô chê, mãng cầu, đu đủ | One smoothie guide, not one record per fruit; condensed-milk and dairy note. |
| Trà sữa | tea style (3), toppings (2), fresh milk with brown-sugar pearls | Tea base, toppings, sweetness and ice; the tea-free pearl drink is kept distinct. |
| Trà tắc / trà chanh | trà tắc, trà chanh, trà chanh giã tay | Cheap citrus teas; `trà đá` is vocabulary and a note, not its own guide. |
| Rau má | plain, with đậu xanh, with đậu xanh and coconut | A local refresher; no health claims reproduced. |

**Secondary candidates, not created:** trà đá (kept as a vocabulary term and a sentence in the trà tắc guide because whether it is complimentary varies), sữa đậu nành, nước sâm and sữa chua đá. No usable Đà Nẵng evidence was found in this pass and none merits a standalone guide yet. They are a good candidate for a later pass with local evidence.

**How it respects the data rules**

- No venue associations, no coordinates, no prices of ours and no images. Dishes without linked places show a **Look for it locally** panel (from the new optional `whereNote` guide field) instead of "Recommendations coming soon", because an everyday juice counter or cane cart needs no named restaurant. The persistent Where to eat tab remains.
- New dishes use the existing neutral text fallback on cards and details. All 43 existing illustrations and their approval decisions are unchanged (`photos.json` untouched; a regression test asserts exactly 43 photo entries).
- Price statements appear only inside `discoveryNote` with scope, date and a caveat that they are national or delivery-app ranges and not Đà Nẵng surveys. They are not in any price field.
- New optional fields: `drinkKind` on dishes (`coffee` | `everyday`, drinks only; the seven new dishes use `everyday`) and `whereNote` on guides. Both validated; documented in the data contract.
- Every record carries sources and a check date (2026-12-11). Source notes say what the page was used for, not that it proves a venue claim.

**Evidence base (main sources):** localvietnam.com guides to nước mía, coconut and milk tea (pages updated May 2026), the vietpin.com non-coffee guide for Đà Nẵng (4 Dec 2026), Pharmacity on sữa tươi trân châu đường đen, azcuisines and a Báo Quảng Ninh feature on trà tắc, a VOV article and a recipe page on rau má đậu xanh, the toplist.vn Đà Nẵng smoothie list, and a consumer guide to common juice combinations. These are general travel and food sources; fruit lists for nước ép and sinh tố were corroborated by delivery-app listings that do not state a city, so a local reviewer should confirm that the listed fruits are what Đà Nẵng counters actually offer.

**Open points for review:** the Vietnamese wording of the copyable order phrases (one to three per guide); whether `thơm` or `dứa` is the usual central word; whether `Sữa tươi trân châu đường đen` belongs inside the milk tea guide (kept there so it is not mistaken for tea).

## 2. Chè menu (commit "Expand the chè menu")

Added chè khúc bạch, chè bưởi and chè chuối nướng to the existing guide (10 options, 4 groups). All seven original options, their term IDs, translations, phrases (plus one new "hot or cold?" phrase) and search behaviour are preserved and covered by a test.

- Fruit & jelly-style chè: Thái sầu riêng, Thái không sầu riêng, khúc bạch. Both chè Thái versions stay together and first.
- Pomelo & banana: chè bưởi, chè chuối nướng.
- Beans & sesame and Mixed desserts are unchanged.

No standalone chè Thái card was created because the two versions are already the first thing in the menu and search for `chè thái`, `pomelo` or `grilled banana` finds the chè guide. Chè xoa xoa hạt lựu and chè dừa dầm appear in Đà Nẵng shop lists but no source explained them well enough to describe, so they were left out rather than guessed. Evidence: two VinWonders articles of July 2025 and a dienmayxanh explainer for khúc bạch. No shop prices or endorsements were reused.

## 3. Sorting (commit "Add one compact Sort control")

One control, one set of helpers (`sortPlaces`, `sortPlaceGroups`, `sortDishes` in `pilot/core.js`, option helpers in `pilot/hotel.js`), reusing the existing recommended and distance ordering.

| View | Choices | Notes |
| --- | --- | --- |
| Places | Recommended, A–Z, Nearest to my hotel | Replaces the separate "Near my hotel" toggle; sort sits beside the result count. |
| Dish → Where to eat | same three | A–Z is now available without a hotel. |
| Map | same three | Physical branches stay ungrouped. "Guide order" is now Recommended (personal picks first). |
| Discover | Guide order, A–Z | Dishes have no distance. |
| Saved | none | A short personal list; a control would add weight, not value. |

Rules kept: eligible branches are filtered before brands are grouped; a brand group follows its closest eligible branch (or its brand name for A–Z); unknown distances sort last and are never treated as zero; only sourced coordinates count; the Nearest option exists only when a hotel is saved, and falls back to Recommended if the hotel is removed. No price sort was added because units and scopes (per person, per item, owner estimates, ranges) are not comparable. Alphabetical order uses the Vietnamese locale so Ă, Đ and similar sort as a Vietnamese reader expects. Sort choices persist while moving between detail and list and between views within a session, and are cleared by the existing Reset actions.

## 4. Map (commit "Refine the map basemap")

**Providers evaluated.** Current: OpenFreeMap "Liberty" vector style rendered with MapLibre over Leaflet, OpenStreetMap raster as automatic fallback. Alternatives considered: OpenFreeMap Positron/Bright (same free, keyless service; Positron is too pale for a food map), OpenStreetMap raster only (the fallback today; busy), and Mapbox or MapTiler styles (a better-known look but require an account and key, quotas and a billing decision). **No paid service, account or key was introduced and no dependency was added.** The recommendation is to keep OpenFreeMap and restyle it, which is what this change does.

**What changed.** The restyle lives in `simplifyStyle` for Liberty only:

- Calm palette taken from the guide (warm land, grey-jade water, pale parks, sand-coloured beach), with a clear road hierarchy: warm amber major roads, white mid roads, faint minor roads; paths and service roads only appear when zoomed in.
- Labels prefer `name:vi` over `name_en`, so the bay reads Vịnh Đà Nẵng and local street names are not replaced by English. Neighbourhoods are quiet spaced capitals; Đà Nẵng and Hội An are bold; no icon sprites.
- Removed: rail, one-way arrows, highway shields, 3D buildings, boundaries, the global raster, hospital/school/pitch land-use colours and every commercial POI. Restored a small landmark allowlist (attractions, museums, places of worship, harbour, airport, stadium) and markets, at zoom 14 and above.
- Pins are smaller at city-wide zoom to reduce overlap and full size when zoomed in or selected. Selected pins, numbering, list synchronisation, preview sheet, hotel marker, Google Maps directions, attribution and the OSM fallback are unchanged.

Light and dark were compared conceptually only. The guide has no dark theme, so a dark basemap would clash with the surrounding interface; the palette is a single object (`MAP_PALETTE`) so a dark variant would be a data change if the interface ever offers one. The map remains useful with 20 of 90 places pinned; unpinned places stay in the list with directions and no invented position.

## Architecture decisions

- Optional, backward-compatible fields only (`drinkKind`, `whereNote`); no new entity, route or tab.
- Sorting is state on the existing view state, not a new store; pure helpers are unit-tested.
- Basemap changes stay inside the existing style transform, so removing the commit restores the previous map.
- `.gitattributes` marks `pilot/vendor/**` as `-text` so the vendored Leaflet integrity hashes hold on Windows checkouts (this fixed an existing failing test on this machine).

## For coordinated integration with the venue-research branch

No new venue associations or place metadata are required. For later: (1) distance sorting only becomes useful as coordinate coverage grows; (2) Nee Cafe (8 Lê Duẩn) and Tiệm Nước Mẹ Rót (142 Trịnh Đình Thảo) remain backlog leads that need direct operator evidence before becoming drink venue records; (3) if drink venues are later linked to the new drink guides, the `whereNote` panel is replaced automatically by the linked list.

## Validation (Windows, Chrome channel, Python 3.13 embeddable, Node 24)

- `scripts/validate.py` (also with `-O`): passed. Python unit tests: 20 passed (one new for the new fields).
- Node unit tests: 39 passed (new: sort helpers, brand grouping after filtering, unknown distances, style refinement, label contrast).
- Chromium browser suite: 85 passed, including the new `everyday-drinks`, `che-menu` and `sorting` specs at 320, 390, 768 and 1366 px (no horizontal overflow, 44 px sort controls, keyboard operation, search, state preservation, branch grouping with and without a hotel).
- `npm run build` (50 dishes, 90 places, 107 associations) and `npm run review` succeeded. The standalone review file and the built `dist/` were opened and checked for the new category, drinks and detail.
- Real vector map checked manually with software WebGL at 320, 390, 768 and 1366 px and zoom 12 to 16, including a selected pin, preview sheet and hotel marker. The raster fallback is covered by the existing tests.
- **Not run:** Firefox and WebKit (the cached builds on this machine do not match the installed Playwright; CI installs them). The Chromium suite is also the only engine that exercised the new specs here. Hosted verification and independent culinary acceptance are separate steps.

## Remaining questions

1. Is a one-tap "Nearest to my hotel" shortcut worth restoring on Places now that Sort is a select (two taps)? The Set my hotel banner above the list still prompts when no hotel exists.
2. Should Discover's Sort offer an A–Z for dishes at all, given 50 dishes? It is cheap and hidden behind a compact control; remove it if reviewers find it noisy.
3. Do reviewers want the Saved list sortable once it grows?
4. Local confirmation of the fruit lists and of how Đà Nẵng counters say thơm/dứa and sa pô chê.

## Consolidated acceptance addendum

The 20-pin statement and earlier local test limitations above refer to the standalone feature branch. Its CI completed successfully across all three engines (run 48740240757). The combined candidate integrates location research (46 qualified positions after two withheld), maintains 50 guides / 43 images, removes dish thumbnails from restaurant map previews and supports switching co-located venues. Combined CI and owner acceptance remain separate. See [consolidated acceptance](CONSOLIDATED-ACCEPTANCE-2026-12-11.md).
