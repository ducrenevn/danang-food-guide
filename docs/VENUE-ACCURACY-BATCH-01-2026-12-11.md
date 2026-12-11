# Venue accuracy — research batch 01 (11 December 2026)

**Scope:** bounded research and proposed data changes based on `feat/guide-foundation@f73b918b00246cc3efc89415a4c04f74c5cb8785`. No new places, dish joins, imagery, runtime, provider or hosting changes. This is not a claim that all venues were independently checked today.

## Baseline audit

90 physical place records, all currently marked `verified` under the existing editorial contract; 20 have stored coordinates, 70 do not. Of the 70, 31 have a Google Place ID (directions aid, not pin or reusable coordinate evidence), and 39 have neither. All have addresses. A populated field is not independent acceptance or a live status guarantee. This batch preserves those counts.

## Listing improvements

| Stable ID | Evidence and change |
| --- | --- |
| moc-quan-seafood | [Operator contact](https://mocseafood.com/lien-he) confirms Da Nang address and 10:30–23:45, last order 22:30. [Michelin](https://guide.michelin.com/vn/en/da-nang-region/da-nang_2984390/restaurant/moc) lists 10:30–22:30. Retain distinction, not assume a late kitchen. |
| banh-xeo-tom-nhay-co-ba | [City food guide](https://www.foodtourdanang.vn/banh-xeo-tom-nhay-co-ba) confirms address and reported 09:30–21:30, now surfaced in openingHours. No price unit invented. |
| banh-canh-yen | [Michelin](https://guide.michelin.com/en/da-nang-region/da-nang_2984390/restaurant/banh-canh-yen) lists 06:00–22:00; [older city tourism article](https://visitdanang.travel/vi/tin-do-am-thuc-khong-the-bo-qua-danh-sach-36-nha-hang-michelin-da-nang) lists 07:00–21:00. Preserve caveat and consolidate repetitive cash advice. |
| bun-mam-ba-dong | [Michelin](https://guide.michelin.com/hk/en/da-nang-region/da-nang_2984390/restaurant/ba-%C4%91ong) identifies crispy roast pork, mixed toppings and fresh sugarcane juice; add ordering suggestion. Existing competing street address still needs direct confirmation. |
| thai-market-vincom | [Tenant listing](https://vincom.com.vn/brand/thai-market) confirms floor 4; [mall operator](https://vincom.com.vn/vincom-plaza-ngo-quyen/gioi-thieu/) confirms 910A Ngô Quyền. Add complete address; do not substitute mall opening hours or centroid for tenant data. |
| roots-plant-based-tran-bach-dang | [Branch operator](https://rootsplantbasedcafe.com/da-nang/) confirms cold-pressed juices at this location; add to existing ordering note, without claiming a budget price. |
| kurumi-my-da-dong | [Current Vietnamese branch](https://kurumi.vn/vi/locations/danang), [menu](https://kurumi.vn/vi/locations/danang/menu), [drinks menu](https://kurumi.vn/en/locations/danang/menu?tab=drinks): add ordering examples with per-item scope and date, note current address versus older listing. No new dish associations. |
| vinh-hanh-hong-kong | [Local menu transcription](https://khamphadanang.vn/dia-diem/nha-hang-vinh-hanh/) supports roast duck/pork/char siu rice and noodles, strengthening older AI-review-summary-only evidence. No current menu prices inferred. |
| the-roof-da-nang | [Operator menu](https://www.theroofdanang.com/menu) lists seasonal juice, lemonade and chilled coconut; surface non-alcoholic options with dated per-drink examples. This is a premium venue, not evidence of cheap street drinks. |
| bar-do-yeu-hoang-van-thu | [Local editorial profile](https://lifeofdanang.com/places/bar-do-yeu) lists public operator Instagram handle @bardoyeu; provide direct-confirmation route. This is still secondary evidence, not a claim of operator contact or verified live hours. |

The search-indexed source text and available pages were used; no telephone calls, on-site visits, or firsthand operator confirmations were made. Source dates describe research, not guaranteed operation. Existing personal/researched status, stable IDs, brand groups, approval flags and stored locations are preserved.

## Map research: leads, not accepted pins

- KURUMI: [OSM node 8754806961](https://www.openstreetmap.org/node/8754806961) is indexed by [GeoView](https://vn.geoview.info/kurumi_healthy_vegan_desserts_and_food%2C8754806961n) as N23 An Thượng 37 (OSM edit timestamp 2025-04-22). This conflicts with the current operator's 17/22 Mỹ Đa Đông 12. Do not import the old pin; establish whether these addresses genuinely identify the same physical entrance.
- Thai Market Vincom: [OSM mall way 693393717](https://www.openstreetmap.org/way/693393717) is indexed as Vincom Plaza at 910A Ngô Quyền. It is a mall building, not an exact tenant location. Keep the tenant address and floor; consider a clearly labeled building/entrance location only after product/contract review.
- Madame Lân and Cộng Bạch Đằng appear near other named map features in search results, but no directly verified exact branch OSM record was retrieved. Third-party GPS results have unclear provenance/redistribution rights. Do not convert nearby landmarks to pins.
- Direct Nominatim and Overpass query access was unsuccessful in this environment. No Google Maps coordinates were extracted or republished; the existing Google Place IDs are retained only as directions aids. Existing 20 pins also need a provenance/rights audit, including older tourism/third-party map-link sources.
- For the next location pass, use an appropriately licensed source such as independently surveyed owner pins or OSM features with correct branch/address, documented feature IDs and dates; ensure OSM attribution and any applicable database-license obligations before publication. Review location precision and source provenance; a bounding-box check alone is insufficient. A mall/complex centroid is not an unlabeled branch pin. Where maps cannot be reconciled, prefer a valid directions link and a missing pin.

## Remaining coordinate queue (snapshot, 70 records)

Prioritize independently verifiable everyday food near the beach/hotel corridors and city center, then distinctive venues and branch families. Do not treat Place ID presence as verification. Unmapped venues without Place ID: 39; with Place ID: 31. The order below mirrors catalogue order, not an editorial rank.

| ID | Address | Place ID recorded? |
| --- | --- | --- |
| ca-phe-muoi-hue-3 | 254 Trần Phú, Đà Nẵng | No |
| bo-ne-lan-huong | 110 Nguyễn Chí Thanh, Đà Nẵng | Yes |
| bun-cha-thai-phien | 113B Thái Phiên, Đà Nẵng | Yes |
| cao-lau-hoai-pho | 255 Nguyễn Chí Thanh, Đà Nẵng | Yes |
| pho-bun-cha-ha-noi-xua | 21 Ngô Thì Sĩ, Đà Nẵng | Yes |
| banh-xeo-tom-nhay-co-ba | 248–250 Trưng Nữ Vương, Đà Nẵng | No |
| moc-quan-seafood | 26 Tô Hiến Thành, Đà Nẵng | No |
| hu-tieu-co-ut | 5 An Nhơn 14, Đà Nẵng | No |
| banh-canh-yen | 253 Nguyễn Hoàng, Đà Nẵng | No |
| bun-mam-ba-dong | 145 Huỳnh Thúc Kháng, Đà Nẵng | No |
| com-ga-lan | 520 Trưng Nữ Vương, Đà Nẵng | No |
| banh-loc-hue-ba-van | 17 An Cư 2, Đà Nẵng | No |
| banh-cuon-nong-hoa | 4 Nguyễn Duy Cung, Đà Nẵng | Yes |
| com-tam-trinh-nguyen-van-thoai | 179/1 Nguyễn Văn Thoại, Đà Nẵng | No |
| pho-bi-beo | 809 Ngô Quyền, Đà Nẵng | No |
| pho-ga-trang-an-fpt | 102 Trần Quốc Vượng, Khu đô thị FPT City, Đà Nẵng | Yes |
| bep-cua-ngoai-le-quang-dao | 165–167 Lê Quang Đạo, Đà Nẵng | Yes |
| bep-hue-nguyen-van-thoai | 185 Nguyễn Văn Thoại, Đà Nẵng | No |
| madame-lan-bach-dang | 4 Bạch Đằng, Đà Nẵng | No |
| ctao-hai-chau | A15–A16, đường 2 Tháng 9, Đà Nẵng | Yes |
| nic-food-ngu-hanh-son | 282 Ngũ Hành Sơn, Đà Nẵng | Yes |
| tay-son-cuon-2-thang-9 | 536 đường 2 Tháng 9, Đà Nẵng | Yes |
| vietnom-local-eatery-da-nang | 95–97–99 Mai Thúc Lân, Đà Nẵng | Yes |
| ram-cuon-cai-di-hoa | Kiệt 231 Lê Duẩn, Đà Nẵng | Yes |
| ram-cuon-cai-ba-thanh | 14/22 Đào Duy Từ, Đà Nẵng | Yes |
| bun-thit-nuong-kim-anh-huynh-thuc-khang | 63 Huỳnh Thúc Kháng, Đà Nẵng | Yes |
| quan-nhan-chao-vit | 83 Phan Tứ, Đà Nẵng | Yes |
| chao-ngheu-o-hoen | 8 An Thượng 37, Đà Nẵng | No |
| moi-lau-nuong-nui-thanh | 114 Núi Thành, Đà Nẵng | Yes |
| thai-market-vincom | Tầng 4, Vincom Plaza Ngô Quyền, 910A Ngô Quyền, Đà Nẵng | No |
| tinh-quan-tran-nhat-duat | 11 Trần Nhật Duật, Đà Nẵng | No |
| chay-an-lac-an-tu-cong-chua | 12 An Tư Công Chúa, Đà Nẵng | Yes |
| che-lien-hai-phong | 175 Hải Phòng, Đà Nẵng | Yes |
| irini-greek-ngo-thi-si | 41 Ngô Thì Sĩ, Đà Nẵng | Yes |
| adobo-mexican-grill | 23 An Thượng 2, Đà Nẵng | Yes |
| roots-plant-based-tran-bach-dang | 266 Trần Bạch Đằng, Đà Nẵng | No |
| two-ladies-kitchen | 28 An Thượng 4, Đà Nẵng | Yes |
| epic-vietnamese-bistro | 10 An Thượng 5, Đà Nẵng | No |
| kurumi-my-da-dong | 17/22 Mỹ Đa Đông 12, Đà Nẵng | No |
| la-vegan-an-thuong-24 | 48 An Thượng 24, Đà Nẵng | No |
| soul-savor-nguyen-van-thoai | 72/21 Nguyễn Văn Thoại, Đà Nẵng | No |
| loving-vegan-le-quang-dao | 61 Lê Quang Đạo, Đà Nẵng | No |
| khong-vegan-phan-ton | 81 Phan Tôn, Đà Nẵng | No |
| nomad-kitchen-an-thuong-32 | 21–23 An Thượng 32, Đà Nẵng | No |
| thia-go-phan-thuc-duyen | 53 Phan Thúc Duyện, Đà Nẵng | No |
| jeremys-kitchen-panoma | Shophouse P101-03, Panoma 1 Tower, Ngũ Hành Sơn, Đà Nẵng | No |
| com-tam-kim-ngan-2 | 10 Châu Thị Vĩnh Tế, Đà Nẵng | Yes |
| gypsy-rooftop-dong-da | 20 Đống Đa, Đà Nẵng | No |
| lu-noodle-nguyen-chi-thanh | 261–263 Nguyễn Chí Thanh, Đà Nẵng | No |
| vinh-hanh-hong-kong | 92 Phan Châu Trinh, Đà Nẵng | Yes |
| dimsum-a-duc-phan-chau-trinh | 70 Phan Châu Trinh, Đà Nẵng | No |
| pho-thin-tran-quoc-toan | 68 Trần Quốc Toản, Đà Nẵng | No |
| pizza-4ps-indochina | Indochina Riverside Building, 74 Bạch Đằng, Đà Nẵng | No |
| si-dining-giang-chau | 1 Giang Châu 2, Đà Nẵng | No |
| ca-phe-long-le-loi | 123 Lê Lợi, Đà Nẵng | No |
| cong-ca-phe-bach-dang | 96–98 Bạch Đằng, Đà Nẵng | No |
| namto-house-bach-dang | 68 Bạch Đằng, Đà Nẵng | Yes |
| yen-yakiniku-tran-quoc-toan | 38 Trần Quốc Toản, Đà Nẵng | Yes |
| yen-yakiniku-nguyen-van-thoai | 191 Nguyễn Văn Thoại, Đà Nẵng | Yes |
| yen-yakiniku-binh-minh-6 | Lô B24, khu B2.2, Bình Minh 6, Đà Nẵng | No |
| yen-yakiniku-hoa-khanh | C111-L311, tầng 3 MM Supercenter, Hòa Khánh, Đà Nẵng | Yes |
| kin-kin-ba-huyen-thanh-quan | 59 Bà Huyện Thanh Quan, Đà Nẵng | Yes |
| kin-kin-ton-that-dam | 59 Tôn Thất Đạm, Đà Nẵng | Yes |
| kin-kin-phan-chau-trinh | 339 Phan Châu Trinh, Đà Nẵng | Yes |
| thai-market-tran-quoc-toan | 4 Trần Quốc Toản, Đà Nẵng | Yes |
| thai-market-nguyen-van-thoai | 183 Nguyễn Văn Thoại, Đà Nẵng | No |
| thai-market-binh-minh-5 | 43 Bình Minh 5, Đà Nẵng | No |
| east-west-brewing-beachfront | 1A Võ Nguyên Giáp, An Hải, Đà Nẵng | No |
| the-roof-da-nang | Third floor, 1A Võ Nguyên Giáp, An Hải, Đà Nẵng | No |
| bar-do-yeu-hoang-van-thu | 87 Hoàng Văn Thụ, Hải Châu, Đà Nẵng | No |

## Deferred improvements

See [product backlog](PRODUCT-BACKLOG.md). This batch does not create drinks/dessert records, sorting controls or map changes. Photography generation is paused; preserve the finished 43-dish catalogue and all existing approvals. Owner visual acceptance remains separate.

## Validation boundary

Precommit structural checks: all 90 stable IDs preserved; no changes to existing coordinates, coordinateSource, Place IDs, maps links, provenance, kind, brand groups, structured price objects or image fields; all records retain address and HTTPS source/date shape. Verify full repository validators, unit/build and browser tests in CI or local checkout. No runtime/hosted verification or deployment performed here.

## Later integration status

Batch 02 screened the entire original 70-place queue and supplied 28 candidate coordinates. See [venue location research](VENUE-LOCATION-RESEARCH-2026-12-11.md) and [consolidated acceptance](CONSOLIDATED-ACCEPTANCE-2026-12-11.md) for the superseding location review. The original queue is historical.
