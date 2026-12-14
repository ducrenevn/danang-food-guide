# Taste Da Nang — product and editorial backlog

Recorded 11 December 2026 from owner direction. Research and improving existing listings come first. This file records future work, not authorization to implement or publish those features now. Use the [data contract](DATA-CONTRACT.md) and the reviewer principles (documentation PR #10 until reconciled). Preserve the completed dish illustration catalogue; no additional photography work at present.

## Later: everyday affordable drinks (editorial expansion)

**Principle:** visitors need to discover everyday, genuinely affordable local drinks, not only coffee chains, expensive rooftop bars or destination cafés. Explain how to order, when to find them, what is commonly added, and where they are readily available. Local stalls, markets and juice counters may be enough; do not force every drink into a branded venue recommendation. Distinguish a fresh-pressed drink from a syrup drink, a whole coconut from bottled coconut water, and a blended smoothie from juice. Price guidance must use dated local evidence and clear per-glass/coconut/size scope. Avoid suggesting every café has every drink.

| Priority | Candidate concept | Direction / possible menu options |
| --- | --- | --- |
| High | Trà sữa (milk tea) | Classic black/jasmine/oolong milk tea; pearls (trân châu), jelly, sweetness and ice; size and topping costs. Distinguish milk tea from fresh milk with brown-sugar pearls. |
| High | Nước ép (fresh juice) | Orange (cam), pineapple (dứa/thơm), guava (ổi), watermelon (dưa hấu), carrot (cà rốt), passion fruit (chanh dây); distinguish fresh pressing/blending and added sugar/water. Look for local juice stalls rather than only premium cafés. |
| High | Nước mía (sugarcane juice) | Fresh pressed cane; common tắc/kumquat or lime additions; ask about ice and glass size. Useful street-side discovery, often no named shop needed. |
| High | Nước dừa / dừa tươi (fresh coconut water) | Coconut served whole or fresh water in a glass; distinguish fresh coconut from coconut milk and coconut coffee. |
| High | Sinh tố (smoothies) | Avocado, mango, banana, soursop, sapodilla, jackfruit; milk/condensed milk, ice and optional dairy-free variants where evidenced. No duplicate dish for every fruit. |
| High | Trà tắc / trà chanh (kumquat or lime tea) | Simple, low-cost refreshing tea, plus fruit teas only where meaningful. |
| Medium | Rau má (pennywort drink) | Plain or mung bean (đậu xanh), coconut variants. Locally relevant, research actual availability and price. |
| Medium | Trà đá (iced tea) | Everyday accompaniment at eateries; sometimes complimentary, sometimes charged; never promise free. |
| Medium | Sữa đậu nành (soy milk) and nước sâm (herbal drink) | Research fresh hot/cold soy milk and local herbal refreshments, not health claims. |
| Medium | Sữa chua / sữa chua đá (yogurt drinks/desserts) | Distinguish drinkable iced yogurt from spoonable desserts; decide whether own guide justified. |
| Optional | Trà trái cây, matcha/cacao and local yogurt/fruit combinations | Add selectively if visitor value warrants. Do not recreate exhaustive café menus. |

Potential future source leads (not venue recommendations or current price promises):
- [Nee Cafe operator menu](https://thecupscoffee.vn/nee-cafe/) at 8 Lê Duẩn: published examples of fresh juices 25k, milk-tea/boba variants around 30k, iced yogurt 23k VND; investigate current menu and budget positioning. Not in current catalogue.
- [Tiệm Nước Mẹ Rót directory listing](https://vietspots.com/en/m/685), 142 Trịnh Đình Thảo: pennywort, fruit juice, coconut water and sugarcane; listings are preliminary and hours conflict internally. Seek direct operator/branch evidence before importing. Not in current catalogue.
- [Bà Đông Michelin profile](https://guide.michelin.com/hk/en/da-nang-region/da-nang_2984390/restaurant/ba-%C4%91ong) mentions sugarcane juice with noodles; existing venue, not proof of current drink price. 
- Existing ROOTS, KURUMI, Cộng and The Roof have useful drink examples but must not stand in for local budget stalls. Research representative affordable street menus separately.
- [Local non-coffee guide](https://vietpin.com/danang/column/en/cafe-no-coffee) is a discovery lead for fresh juice, coconut, cane, smoothies and ordering language. Corroborate claims before publication.

Review the current drink taxonomy and existing coffee/dessert entries first. Prefer a few distinct guides with meaningful menu variations, rather than separate records for every fruit, topping or sweetness level. Consider Vietnamese/English names and aliases, search, copyable phrases (ít đường = less sugar, ít đá = less ice; không đường / không đá when useful), whether ice and milk are included, and honest ingredient/allergy caveats. No imagery generation now.

## Later: chè menu refinement

The existing `che` guide already has seven options in three groups: Fruit & jelly-style chè (chè Thái sầu riêng, chè Thái không sầu riêng), Beans & sesame (mung bean, red bean, black sesame), and Mixed desserts (thập cẩm, ba màu). The guide has a useful no-durian phrase and ingredient caveat. Chè Liên's current branch note already recommends both chè Thái options.

Keep chè Thái discoverable in the existing menu and search; distinguish the with-durian and without-durian versions, and explain why the fruit/jelly/coconut style differs from bean desserts. Review additions such as chè bưởi, chè chuối, chè khúc bạch and regional/local variations when supported by menus and actual visitor benefit. Consider hot/cold or other natural groupings only if the expanded options make that meaningful. Avoid a separate chè Thái dish unless a concrete standalone discovery need is established. Do not imply all shops sell every variety. This is editorial work under the existing guide v1 contract, not a new taxonomy.

## Later: explicit sorting

Current runtime already supports recommended/distance ordering for Places and dish recommendations (distance requires a hotel reference); Map has separate state and the existing contract requires branch filtering before grouping. Do not recreate distance logic.

Proposal to review: a compact, discoverable Sort control with recommended as default, alphabetical A–Z (locale-aware display names) and nearest to my hotel where the reference is available. Consider category-specific sorts only when useful; price sort is deferred until price unit, scope and evidence are genuinely comparable. Unknown values sort last; do not infer zero cost or distance. Maintain search/filter/group results and state when opening/closing details, preserve focus/keyboard and touch usability, avoid adding tabs or controls that duplicate existing filters. Agree on Discover/Places/Map/Saved scope and state before runtime work.

## Later: map refinement

Follow [existing map design handoff](MAP-VISUAL-REFINEMENT-HANDOFF-2026-12-11.md): calmer basemap, readable Vietnamese labels, clearer street/water/landmark hierarchy, uncluttered pins and good mobile/laptop behavior. Retain attribution, privacy, hotel and physical-branch identity. Evaluate provider, licensing, performance and fallback before switching anything. Treat coordinate coverage/accuracy as a separate research workstream and do not let a beautiful map disguise missing location evidence.

## Sequence

1. Review and improve existing venue evidence, correct exact branches, addresses, menu/order advice and reported hours; separately acquire legitimate pin evidence.
2. After owner/independent review, reconcile principles PR #10 and accept the bounded research batch; avoid unrelated runtime changes.
3. Research and curate affordable drinks and dessert options in a later editorial pass; preserve catalogue compatibility and existing image policy.
4. Design and validate sorting and map refinements in focused later implementation tasks. No photography generation, paid tools, new infrastructure or automatic publication implied.

## Consolidated acceptance status (11 December 2026)

Seven high-priority drink guides, three additional chè choices, sort controls and the light-map refinement are implemented in the combined candidate. Earlier "later" sections are historical requirements, not instructions to implement twice. Remaining: local drink/translation acceptance, chè xoa xoa hạt lựu and other local variants, secondary drinks, 44 unconfirmed venue locations, legacy pin rights audit, owner visual acceptance and private QA/contribution spreadsheet reconciliation. Photography remains paused (43 existing illustrations; seven neutral drink fallbacks). See [consolidated acceptance](CONSOLIDATED-ACCEPTANCE-2026-12-11.md).

## Feature-completion direction — 11 December 2026

The consolidated app was published at `c473fbfb33b518548abf3bb6582604bb22c84451` (Pages run 48757348796). The owner identifies **a dish-specific map inside the Where to eat modal** as the last major planned feature. Follow [dish recommendation map and final review handoff](DISH-RECOMMENDATION-MAP-AND-FINAL-REVIEW-2026-12-11.md). After that, prioritize independent critical acceptance and content refinement over feature expansion. The map is implemented on `feat/dish-recommendation-map-20261211`; see [implementation record](DISH-RECOMMENDATION-MAP-IMPLEMENTATION-2026-12-11.md) for decisions and remaining issues.

### Next content batch — desserts and everyday street snacks

Chè currently has ten options in four groups. Owner requested chè bắp, chè đậu đỏ and kem flan; chè đậu đỏ is already present in Beans & sesame. Check its discoverability (especially collapsed groups and search) rather than creating a duplicate. Research chè bắp as an additional menu option; prioritize locally relevant chè xoa xoa hạt lựu; review whether kem flan/bánh flan deserves an independent dessert guide with contextual cross-reference from chè or a clearly scoped related menu option. Do not imply flan is itself a sweet soup or available in every chè shop.

Owner-requested snack candidates: chuối chiên, khoai lang chiên, bánh cá. Confirm the exact local preparation and meaning of bánh cá; the name is ambiguous without context. Choose independent guides only for distinct foods; group genuine variations rather than splitting trivial ingredients. Other research candidates, not accepted listings: bánh tiêu, bánh cam/bánh rán, bánh tráng nướng/trộn, cá viên chiên and bánh kẹp. Prioritize actual local street snacks, affordable treats, markets, small counters and useful time/ordering guidance. Verify Vietnamese names/diacritics, translations, preparations, local availability and source-qualified price units before addition. No invented restaurant associations or pins; whereNote/local discovery is sufficient where named recommendations are unnecessary. Keep existing photo assets and neutral fallback; no additional photography until requested. Preserve stable IDs, current schema, public-data boundary and independent editorial/translation acceptance. Reconcile private QA and contribution sheets separately.

These are content research priorities, not a claim that every candidate is common locally or verified. No additional runtime feature is required to add them.


## Content expansion quality checkpoint — 14 December 2026 (candidate)

The content branch contains 91 guides, 313 vocabulary terms and 131 research leads. [Editorial quality pass](CULINARY-QUALITY-PASS-02-2026-12-14.md) and [venue queue](LOCAL-VENUE-RESEARCH-2026-12-13.json) supersede earlier quantity-focused priorities. Next: independent review of cuisine wording and tags; verify priority venues, exact branches and dish variants; location and imagery work; full regression acceptance. Do not treat research leads as verified public places. Keep further new dishes selective until these gaps close.
