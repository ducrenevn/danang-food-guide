# Culinary content Batch 02 — Everyday food and regional specialties
Date: 2026-12-11 (Da Nang). Review branch only; not approved for live publication.
Predecessor: b558357b32f849057cc038decadcf2206242f4fd. Data checkpoint: f8f6b785582f7a5c355431251baa5fdf3052b42b.

## Architecture review disposition
Owner returned consolidated read-only architecture review of accepted runtime and culinary branch. Product direction accepted; architecture implementation remains proposed and separate.
- Ordinary street-food advice uses existing discoveryNote, because tip is suppressed when How to eat exists. No mandatory street-food flag, extra inline button or new tab. Existing Find a place action suffices. Mention specific recommendations only when an eligible association exists.
- Typical dish occasions = dish.mealTimes; where/when to find = discoveryNote; suggested venue occasions = place.mealTimes and mealTimesBasis; reported schedule = openingHours. Do not imply live availability. Local owner observation: hủ tiếu often eaten in evening in Đà Nẵng, not an exclusive time.
- At least one suitable association is an editorial goal, not a hard validation requirement. No fabricated venues. Keep pending state.
- Preserve physical place IDs and independent branch evidence. Proposed optional brandGroup {id,name} only after architecture implementation; do not add now. Filter before grouping, retain branch-specific directions, saved items, distance, pins, provenance. Brand identity does not confer personal-pick status.
- Proposed drinks place kind and optional genuine drink associations deferred pending implementation. Research drinks venues outside canonical data; ON! former location on hold.
- Use personal/researched for provenance; convenience and special-trip value belong in editorial notes, not new convenient/explore classifications.
- Architecture team owns publication eligibility discrepancy (draft dishes currently visible in accepted runtime), public assets/privacy checks, late-night filter, opening-hours presentation, search aliases/menu terminology, grouping, and drinks. No runtime/schema changes in this batch. Keep drafts/candidates and private intake outside canonical publication assets.
- Phở family retains stable pho-bo ID. Move Phở bò viên into first five options (now fifth). Search for Phở bò and Phở gà is a development compatibility requirement.

## New canonical-shaped proposed records
| Dish ID | Place ID | Branch address | Editorial focus |
|---|---|---|---|
| hu-tieu | hu-tieu-co-ut | 5 An Nhơn 14 | Casual east-bank evening noodles; one useful specific example rather than exhaustive list |
| banh-canh | banh-canh-yen | 253 Nguyễn Hoàng | Central fish-based thick noodles, specialist |
| bun-mam-nem | bun-mam-ba-dong | 145 Huỳnh Thúc Kháng | Regional fermented fish sauce, roast/boiled pork choices |
| com-ga | com-ga-lan | 520 Trưng Nữ Vương | Chicken preparation choices, everyday lunch/dinner |

New records use current enums and existing food kind. All are researched, not owner personal picks. Source URLs and dates in dish/place/join/guide JSON. Hủ tiếu local note uses owner observation plus public listings indicating mixed service times; Nam Vang toppings do not define every hủ tiếu. Bánh canh general noodle flour and ingredient caveats are not claims about one merchant. No branch coordinates or current menu prices inferred. Some source hours conflict and are not stated as definitive. Independent acceptance must confirm source URLs, exact addresses, menu evidence, operating status and any price/coordinates before publication.

## Other edits
Bánh mì discoveryNote encourages trying neighbourhood bakeries and roadside stalls, with existing Where to eat fallback. Bò né discoveryNote explains typical morning service without generalizing individual hours. Phở menu option ordering changed; no photo change.

## Vocabulary
14 shared terms: nuoc, kho, gan-heo, trung-cut, ca-loc, quay-banh, heo-quay, thit-luoc, nem-chua, cha-bo, ga-xe, ga-xe-bop, ga-quay, ga-hap. Distinguish gan (liver) from gân (tendon); existing gan ID remains tendon. No duplicate terms by slug. Menu guidance is general; only branch-specific orderNote is merchant evidence.

## Photography briefs (pending, no assets added)
- Hủ tiếu: clear Nam Vang broth or dry noodles with separate broth, slender noodles, sliced pork, shrimp, quail egg, greens; avoid representing phở or excessive garnish. Consider dry version as future alternate, not necessary for initial card.
- Bánh canh: visibly thick round/irregular slippery noodles, Central fish-based bowl, plausible fishcake or fish pieces; avoid confusing with bún or udon.
- Bún mắm nêm: vermicelli with crisp-skinned roast pork, shredded fresh vegetables/herbs, fermented sauce served separately or lightly tossed; not soup.
- Cơm gà: Central shredded chicken rice with yellow aromatic rice, herbs, onion and pickles; avoid generic Hainanese or fried chicken plate. Label representative preparation.
Use approved existing art direction, representative illustration labeling and licensing/metadata pipeline. Do not fabricate merchant photography. New dishes remain without photo records until assets approved; development must verify missing-image fallback.

## Proposed counts
24 dishes, 31 places, 37 associations, 67 terms, 14 menu guides, 8 eating guides. All proposed dishes have a linked proposed verified place. 20 explicit coordinates unchanged. Geographic place counts: Hải Châu 18, Sơn Trà 6, An Thượng 4, Mỹ Khê 2, Ngũ Hành Sơn 1 (existing taxonomy). Next batch should prioritize beach-side/less represented areas, and owner-suggested family meals/international restaurants; brand metadata awaits architecture.
 
## Validation and outstanding work
Connector JS checks passed: unique dish/place IDs and join pairs; valid food joins; guide/term references; NFC; unchanged personal picks; coverage of all new dishes; no proposed brandGroup or new place kind. Full Python/JS/browser suite not run. New assets not generated/visually inspected. Spreadsheet not changed in Batch 02. No merge/deployment, no schema or runtime changes. Independent culinary and restaurant acceptance outstanding; branch verified status is a proposed publication classification only.
