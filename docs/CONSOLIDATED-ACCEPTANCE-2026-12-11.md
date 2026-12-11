# Taste Da Nang — consolidated acceptance candidate (11 December 2026)

## Scope and ancestry

Branch `review/consolidated-acceptance-20261211` from release `f73b918b00246cc3efc89415a4c04f74c5cb8785`, incorporating PRs #10 (principles), #12 (WebKit stabilization), #13 (initial accuracy/backlog), #15 (stacked location research), and #14 (visitor experience). Each contributing commit remains in Git ancestry. No production merge, deployment, hosting, photography or private spreadsheet edit.

## Combined content and protected records

- 50 guides (43 existing + seven everyday drinks), 90 physical places, 107 associations.
- 43 existing image records / 86 variants, unchanged. Four approved / 39 pending; seven neutral drink fallbacks. No venue images.
- 46 sourced positions (20 original + 26 new OSM-derived records), 44 without coordinates (22 with Place ID; 22 address-only). Original 20 coordinate values and evidence, stable IDs, endorsements, brand groupings, dish associations and structured prices preserved.
- Chè has ten choices, preserving all seven originals. Independent local culinary/translation review remains pending.

## Location review decisions

DeepSeek supplied 28 researched candidate positions. Its evidence table remains a historical snapshot. Integration retains 26 qualified positions and withholds two until entrance corroboration:
 
- `roots-plant-based-tran-bach-dang`: candidate 16.0486599, 108.2478755 ([OSM node 10749874405](https://www.openstreetmap.org/node/10749874405)). The [operator](https://rootsplantbasedcafe.com/da-nang/) gives 266 Trần Bạch Đằng, while the OSM address is 27; [local reporting](https://en.danang.plus/vegan-restaurants-da-nang/) notes conflicting historical social addresses. No exact entrance link established. 
- `ram-cuon-cai-di-hoa`: candidate 16.0686844, 108.2091895 ([OSM node 6152681085](https://www.openstreetmap.org/node/6152681085)). OSM K232/10 differs from the catalogue's Kiệt 231 and local source K231/10. No independent confirmation that these are the same entrance.

Both listings remain visible; directions use their name and address. Retain Bà Đông, Madame Lân, Cộng and Nguyễn Văn Thoại branch positions with visitor-facing caveats; they are not guarantees of the numbered doorway. Correct Thai Market evidence: the other branches have distinct addresses, but are not all mapped. Recheck qualified pins before release.

A corroborated building entrance is acceptable for multi-tenant/upstairs destinations when exact building and tenant address/floor are known. Do not use an unlabeled mall centroid. East West and The Roof share a building position; their independent IDs and unshifted coordinates remain, with a same-location switch in the preview. Gypsy and Pizza 4P's retain building-level evidence. No new pins for unresolved mall tenants.

The source records and [data README](../data/README.md) credit OSM and link the ODbL. Visible venue-data attribution is separate from basemap credits. Confirm scope of ODbL obligations for the mixed database and legacy source rights before production release; no blanket relicense of unrelated content.

## Reconciliation

- Sonnet code and optional fields retained alongside PR #10 product principles and updated counts. Historical reports have explicit addenda rather than overwritten evidence.
- PR #12 dialog-dismissal wait and scoped Discover button selection retained alongside Sonnet sorting tests.
- DeepSeek detail-transition assertions and dynamic map count retained with 50-guide/43-image checks. The Roof menu assertion uses current 60k seasonal juice example.
- Remove associated-dish thumbnail from restaurant map preview. Add a same-location switch, visible venue-data attribution and regression coverage. No fake coordinate offset, new provider or dependency.
- Add exact review branch to existing CI push allowlist and run standalone review export in addition to unit/build/all-engine browser checks.

## Acceptance gates

Sonnet CI run 48740240757 passed the full browser matrix. DeepSeek reported 189/189 local browser cases on its research branch and live re-fetch of 28 features. These are input-branch results, not combined CI. Integration structural checks verified 50/90/43, 46 mapped records, unchanged original pins and protected venue fields. The combined candidate must pass commit-specific CI.

Review real 320/390/768/1366 layouts, co-located venue switching and keyboard navigation, attribution, map fallback, sorting, everyday drink guides and chè. Check local drink menu wording/translation and distinguish national/delivery price evidence from local prices. Confirm remaining pin and licensing questions before production; reconcile the private spreadsheet by stable IDs, preserving decisions. Owner editorial/visual acceptance and hosted verification remain separate.

## Source checkpoints

- Principles: `1c91afb21a514daaba36761c9e40a38c569218ba`
- WebKit fix: `183ac26038ccab7e3475f279a6ab7494d0522a53`
- Initial research: `e0847d01edb67f06d66192c66ea86f36e9c84800`
- Location research: `1cbff4ae410c2981a31adbdda1c40a766a0eb257`
- Visitor experience: `8d2bf32808cc2d57b83041fc28e48b7cc333d92f`

## Combined CI follow-up (11 December 2026)

Run [48754248416](https://github.com/ducrenevn/danang-food-guide/actions/runs/48754248416) at `988f4b44bbba3e17aff03a3dce747e1ceb9c68be` passed dependency installation, unit/data checks, static build, standalone export and browser installation. Browser results: 255 passed, three failed (the same integrated rich-menu regression on Chromium, Firefox and WebKit). The integration had retained the earlier seven-option, three-group chè expectation even though the approved candidate adds three options and one group. The dedicated chè regression checks passed; the shared-location and text-only-preview regression also passed. A test-only correction now explicitly checks ten chè choices and four groups, retaining the exact option/group counts for the other three menus, closed-disclosure assertions and short-menu checks. No catalogue or runtime change. Full replacement CI is required before acceptance.
