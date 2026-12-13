# Taste Da Nang — Photography quality pass 01 and authentic venue media
Date: 2026-12-11. Content review branch. Owner direction: AI food illustrations allowed; actual restaurant footage or no footage.

> **Current policy:** see [Media policy and venue sourcing](MEDIA-POLICY-AND-VENUE-SOURCING-2026-12-11.md). The historical runtime findings below were resolved in the integrated review app; the refined rule permits selected representative AI food illustrations but never generated branded venue media.

> **Coverage update:** See the [11 December completion report](PHOTOGRAPHY-COMPLETION-2026-12-11.md) for the integrated 43-dish catalogue, crop review and outstanding approvals.

## Binding editorial policy
- Dish discovery, dish detail and explicitly identified general food guides may use representative AI-generated food illustrations or properly licensed authentic food photos. Retain existing subtle AI disclosure, accurate alt text and provenance. Do not imply a generated image documents a particular restaurant, portion, price or menu.
- A restaurant's own card, hero and gallery must use authentic footage of the exact physical branch, with sufficient permission/licence and provenance; otherwise use a polished text-only presentation. No AI-generated storefront, interior, exterior, staff, atmosphere, or restaurant-specific food photograph. Do not use representative dish art as a restaurant thumbnail/hero fallback even when labeled. Explicitly linked dish guides remain eligible for their own illustrations.
- Real photos/video can come from owner originals, friends who own the rights and grant permission for public use, or verified rights-cleared merchant/photographer material. A Google Maps photo or public social post is not permission. Confirm exact branch and date where possible; record creator, source, licence/permission, permitted usage, attribution and meaningful alt. Keep private consent evidence outside public assets; remove GPS/EXIF and avoid identifiable customers/staff without appropriate permission. No generic stock venue photo substituted.
- Authentic footage is optional, not a completeness quota. Focus selective venue media on visually distinctive places and contributor-supplied originals. No paid service without authorization. Do not request private customer images or contact details through shared suggestion spreadsheet.

## Runtime finding / architecture-development handoff
Read pilot/pilot.js at the current content checkpoint. placeRow() (around lines 262–268) selects the first associated dish in S.photos and shows it as a "Dish illustration" on noncompact restaurant cards (Places and Saved). Place detail (around lines 643–644) likewise selects an associated dish and calls detailHero(); its credit explicitly says the illustration is not a restaurant photo. This prior behavior is honest but no longer matches the owner's preferred media policy. Existing detailHero() has a text-only class when no representative asset exists. Dish cards have a missing-image fallback. data/places.json has zero image fields across 87 places; the canonical data contract already permits optional image {path,creator,license,attribution,alt,sourceUrl?}, but current restaurant hero/list do not read that field. Do not claim authentic venue media display is implemented.
Requested small development change: remove inherited dish media on place cards/details (including saved and group contexts) and preserve text-only layout. If supporting authentic branch images, use existing optional image contract if sufficient, with exact-branch source/rights checks, proper responsive crops, alt and real-image credits, loading and broken-image fallback. Do not introduce generated venue imagery or require a hero. Decide whether optional video is justified separately; still photographs are sufficient initially. Preserve dish images and their credit behavior, dish–place associations, existing navigation and maps. Test place with/without genuine image, missing/broken image, associated AI dish image not rendered as place hero/thumb, mobile/desktop list consistency and offline export. No runtime or schema modifications authorized in this content pass.

## Existing food asset review
Actual 480px WebP pixels of all 16 unapproved dish candidates fetched from GitHub and visually inspected. Four owner-approved images left unchanged and not reinspected this pass. This is a preview-level culinary/composition screening, not full-resolution inspection or owner approval. Overall strong visual continuity, warm everyday atmosphere, recognizable subject, no obvious branding; repeated table/stool backgrounds may feel formulaic if expanded mechanically. No need to regenerate wholesale.

| ID | Preview assessment | Before acceptance |
|---|---|---|
| pho-bo | Retain candidate: flat noodles, beef, clear broth, greens | Now represents wider Phở family; caption identify beef variation, no assumption chicken is pictured |
| banh-mi | Retain candidate: crisp baguette, sliced sausage, egg, pickles | Ensure sandwich remains legible in wide crop |
| bun-cha | Retain candidate: pork, separate vermicelli, dipping broth and herbs | Preserve distinct dishes in wide crop |
| cao-lau | Retain candidate: thick noodles, pork, crisp pieces and greens | Confirm crisp toppings reflect a plausible local preparation, not generic wonton soup |
| banh-beo | Retain candidate: small white saucers with shrimp topping | Keep several saucers and sauce visible |
| bun-cha-ca | Retain candidate: fishcakes, tomato and pineapple in soup | Distinguish from round-noodle beef soup |
| kem-bo | Retain candidate: recognizable avocado base, ice cream | Tall glass may be cropped at 16:10; test full glass/scoop |
| bun-bo-hue | Retain candidate: thick round noodles, shank, pork hock and sausage | Label mixed-topping version, not every bowl |
| banh-dap | Retain candidate: crisp cracker layered with soft sheet and dip | Verify layered texture at thumbnail |
| bun-ga | Retain candidate: clear chicken broth and fine round noodles | Ensure visual distinction from flat-noodle phở gà |
| hai-san | Retain candidate: scallops, prawns, clams, shared rice | Illustrative selection, not a set menu/portion at a restaurant |
| korean-bbq | Retain candidate: grill, meat and banchan | Do not reuse as Yakiniku hero; verify separate Japanese visual |
| dim-sum | Retain candidate: bamboo steamers of har gow, siu mai and buns | Wide crop should retain multiple types |
| banh-trang-thit-heo | Retain candidate: sliced boiled pork, greens and mắm nêm | Check paper/soft wrapping accompaniments and locally plausible pork cut; not all versions have identical skin/fat |
| nem-lui | Retain candidate: grilled skewers, greens, rice paper and dip | Verify framing, sauce and skewers at thumbnail |
| xoi-ga | Retain candidate: sticky rice, shredded chicken, shallots | Preserve contrast with ordinary cơm gà |
All 16 remain approved=false in pilot/photos.json and manifest. No changes to image files. Full-size 960px assets, file hashes, actual app 4:3/16:10 crop, mobile/desktop display and owner acceptance still outstanding.

## Missing dish illustration production brief (23)
Common style for every candidate: natural editorial food photo look with locally plausible ordinary tableware, moderate real-world serving sizes, gentle daylight or plausible evening ambient light, warm neutral color, no artificial steam, no readable brand/sign, no identifiable people, no imitation of an actual business. Subject centered with room for 4:3 and 16:10 crops; use varied but coherent steel, wood, simple ceramics and neutral backgrounds. Aim for one strong image per dish; use alternatives only when the dish needs more explanation or first candidate fails. Do not put a collaged multi-dish menu on every card. Generate full-resolution originals in the authorized photography workflow; optimize to responsive WebP variants 480/960 following existing manifest, record model/prompt/date/source/rights, file size/hash and accurate alt. Use exact stable IDs. Review culinary accuracy before approval.

| Batch | ID | Representative image direction | Avoid / acceptance criterion |
|---|---|---|---|
| A | hu-tieu | Nam Vang bowl, slender springy noodles, clear lightly golden broth, sliced pork, a few shrimp, quail egg and greens, simple table | Distinct from wide flat phở; no oversized seafood pile; optional dry version separate only |
| A | com-tam | Broken rice plate, char-grilled pork chop, fried egg, compact bì and steamed chả portions, cucumber/pickles, scallion oil, small fish sauce | Grains visibly short/broken, toppings distinct; illustrative combination not universal |
| A | banh-canh | Thick slippery white round or slightly irregular noodles in Central fish-based soup, fishcake/fish pieces, scallion, optional quail egg | Not thin vermicelli, udon platter or seafood feast; noodle thickness obvious |
| A | bun-mam-nem | Rice vermicelli, crispy roast pork, shredded greens and herbs, small fermented fish dressing bowl | Dressed bowl not broth soup; no generic phở styling |
| A | com-ga | Central-style yellow aromatic rice with shredded chicken, onion/herbs, small pickle and soup | Not sticky rice (xôi), fried chicken or generic Hainanese plate |
| A | banh-cuon | Thin silky folded steamed rice rolls, pork/mushroom filling visible in one cross section, fried shallots, chả quế, dip | Distinct from Tây Sơn wrap and bột lọc; thin rice sheet |
| A | che | Representative chè Thái with fruit/jellies and coconut milk, one clear glass or bowl, durian only if labeled | Not smoothie or generic ice cream; crop full dessert; ingredients plausible |
| A | ca-phe-sua-da | Vietnamese iced coffee in simple glass, visible coffee and condensed milk or naturally mixed caramel color, metal phin nearby | No espresso machine branding, whipped cream or excessive milk; differentiate bạc xỉu |
| B | banh-nam | Open leaf parcel revealing thin flat soft rice cake with fine shrimp topping, other folded parcels nearby | Not thick dumpling, not leaf eaten, no oversized whole shrimp |
| B | banh-bot-loc | A few translucent tapioca dumplings with small shrimp/pork visible, opened leaf parcel and dipping sauce | Not bánh nậm or opaque wheat dumplings; show chewy translucence |
| B | banh-cuon-tay-son | Large softened rice-paper roll cut to reveal fried ram, grilled pork, egg, tofu, cucumber/herbs; small nutty sauce | Not thin steamed bánh cuốn, not ordinary gỏi cuốn; crisp inner layer evident |
| B | ram-cuon-cai | Small golden fried ram with broad mustard greens, herbs and dip, one simple wrapped example | Greens prominent; not giant bánh xèo or tortilla |
| B | bun-thit-nuong | Rice vermicelli, grilled pork, fresh greens/pickles, small bowl of thick nutty dressing, optional crisp roll | Distinguish mắm nêm dish and noodle soup; plausible sauce and serving |
| B | com-nha | Shared family meal on table: rice bowls, braised fish or pork, green vegetables and light soup | Not restaurant banquet or individual fixed rice plate; no people needed |
| B | chao | Soft rice porridge, shredded chicken or other clearly identified topping, herbs and ginger, modest bowl | Not congee with arbitrary luxury garnish or intact rice plate; label variant |
| B | lau | Shared simmering Vietnamese hotpot with greens, mushrooms, seafood or meat beside pot, vermicelli | Realistic cookware, no giant artificial steam, avoid unlabelled raw-meat serving claims |
| B | com-chay | Modest vegetarian rice plate with tofu, braised vegetables, greens and soup | No visibly meat/fish toppings; not Western salad bowl; representative only |
| C | ca-phe-den | Simple glass of dark iced black coffee with ice and optional phin | No milk or foam; black coffee can be sweetened, not visually assert sugar-free |
| C | bac-xiu | Glass of pale milk-forward coffee with smaller coffee layer, ice | Clearly more milk than cà phê sữa đá; no cream topping |
| C | ca-phe-dua | Creamy icy coconut-coffee blend with coffee layer, unbranded glass | Not whipped dessert, no implausible garnish; label blended variant |
| C | ca-phe-trung | Small hot coffee glass/cup with pale custard-like whipped egg foam, simple table | No raw whole egg garnish; distinguish salt cream and coconut coffee |
| C | yakiniku | Japanese tabletop grill with modest thin beef cuts, mushrooms and vegetables, tare sauce, small rice bowl | Not Korean banchan-heavy BBQ; no venue-specific interior |
| C | pad-thai | Stir-fried rice noodles with shrimp, tofu, egg, sprouts, crushed peanuts and lime on simple plate | Not noodle soup, not excessive orange coloring; plausible portion |

## Workflow and current state
First A, then B and C; verify every image at 480 and 960, real crops and mobile/desktop, source and licence manifest. Review with owner in a focused gallery/contact sheet. Keep 4 approved assets unchanged; 16 screened candidates still pending approval; 23 missing still need generation/licensed sourcing. All 87 restaurant records currently lack authentic media fields. The image-free restaurant state is acceptable by design, not a missing-data error. No new image files generated or uploaded here. No app JSON, runtime, live release, permissions or schema changes in this pass. Reference: docs/PHOTOGRAPHY-HANDOFF.md, docs/CULINARY-CONTENT-QUALITY-AND-CONTRIBUTIONS.md, docs/CULINARY-QUALITY-PASS-01-2026-12-11.md.
