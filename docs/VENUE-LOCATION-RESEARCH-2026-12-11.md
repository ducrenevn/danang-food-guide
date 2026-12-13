# Venue location research — batch 02 (11 December 2026)

**Scope:** coordinate and listing research across the existing 90 verified physical place records. No new venues, dish joins, imagery, runtime, provider or hosting changes. This document records the evidence used for the canonical changes in `data/places.json`.

## Capability verification

**Model and harness:** AI assistant using Copilot SDK in VS Code (agent profile: General Engineer — DeepSeek V4.1 Flash). Available research tooling in this environment: PowerShell 7, Node.js 24, `curl`, Git, `uv` (Python 3.12) and ordinary HTTPS access. No general-purpose interactive browser tool is exposed; real mapping research was performed through public APIs and operator websites, and the repository's Playwright suite was used for automated browser verification.

**Sources reached successfully:**

- OpenStreetMap Nominatim search and reverse geocoding.
- OpenStreetMap REST API (`api.openstreetmap.org`) for individual node/way metadata.
- Overpass API (public endpoint; alternate mirrors were unreliable) for bounded POI and address extracts.
- Operator websites and public tourism/editorial pages over HTTPS.
- GitHub remote access through Git; GitHub CLI is not installed.

**Google Maps:** ordinary Maps search URLs return HTTP 200, but the content is JavaScript-driven and subject to Google's terms. No Google Maps coordinates were extracted, scraped or bulk-republished. Google Place IDs already in the catalogue remain directions aids only.

### Practical test: three currently unmapped venues

| Venue | Source actually accessed | Identity match | Coordinates | Evidence URL | Limitation |
| --- | --- | --- | --- | --- | --- |
| Madame Lân, 4 Bạch Đằng | Nominatim search; OSM node metadata; operator site `madamelan.vn` | **Matched.** OSM restaurant node named “Madame Lan”; operator confirms “Số 04 Bạch Đằng, phường Hải Châu” | **Accepted:** 16.0813554, 108.2229668 | https://www.openstreetmap.org/node/4352309392 ; https://www.madamalan.vn/ | OSM has no address tag. The node sits at the Bạch Đằng/Trần Phú corner and reverse geocoding names Trần Phú as the nearest road, about 40 m from the Bạch Đằng carriageway. |
| Chè Liên, 175 Hải Phòng | Nominatim; OSM node metadata; existing operator/city sources; web search snippets | **Not resolved.** Nominatim returns a different “Chè Lien” node on Đường 2 Tháng 9, about 1.8 km from 175 Hải Phòng. Existing sources and search results consistently give 175 Hải Phòng, Thanh Khê. A separate OSM node “Che Lien 387” is another branch. | **Withheld** | https://www.openstreetmap.org/node/7600124088 ; https://chelien.com.vn/ | No OSM feature at the confirmed 175 Hải Phòng address. The 2 Tháng 9 node has no address tags and is not accepted. |
| KURUMI, 17/22 Mỹ Đa Đông 12 | Nominatim; OSM node metadata; operator site `kurumi.vn` | **Matched to the current branch.** OSM node carries the exact address, operator website, phone and hours. The older An Thượng 37 node is tagged `disused:amenity` with `old_name` and is not the current branch. | **Accepted:** 16.0457151, 108.2478678 | https://www.openstreetmap.org/node/10310109109 ; https://kurumi.vn/vi/locations/danang | Old node https://www.openstreetmap.org/node/8754806961 must not be used. |

**Decision gate:** reliable location research and repository updates are possible with these sources, so the batch proceeded.

## Coverage before and after

| Measure | Before | After |
| --- | --- | --- |
| Physical place records | 90 | 90 |
| With coordinates | 20 | 48 |
| Without coordinates | 70 | 42 |
| New coordinate records in this batch | — | 28 |
| Address fields changed | — | 1 |
| Opening-hours fields added | — | 1 |
| Official source records added | — | 2 |

All 28 new pins were re-fetched from the live OSM API after the data update; each stored coordinate matched the current OSM feature within 0 m. The raw OSM extract used for matching was kept outside the repository in a temporary working directory and is not committed.

## Existing-pin review

The 20 pre-existing coordinates were reverse-geocoded on 11 December 2026. Twelve nearest-road results differ from the street in the recorded address. Inspection shows side-alley, corner or shared-compound explanations for most: Bà Dưỡng (Kiệt 266 Hoàng Diệu), Bún Chả Cá Hờn (Kiệt 113 Nguyễn Chí Thanh), Bà Bé (Lê Hồng Phong corner), Anh Quân (An Cư 5), NHÀ VIỆT (Hà Bổng), Ba Hưng (Nguyễn Duy Hiệu), Quê Xưa (Núi Thành), Bà Thương (Trần Phú), Bắc Mỹ An market (Mỹ Đa Đông 3), Veteran (Nguyễn Cao Luyện) and Golden Dragon (Đảo Xanh 1). Mì Quảng 1A is nearest Lê Lợi, which is consistent with a north-end 1A Hải Phòng address near that junction. None is demonstrably wrong from the available evidence, but these are publisher pins rather than surveyed doorsteps and should be field-checked if exact arrival matters. No existing coordinate was changed in this batch; the original provenance remains in place.

## Accepted pins

Every row below is a named OSM feature or, where stated, a building/address feature. Confidence reflects identity and address evidence, not a claim that the business was open on the research date.

| Venue ID | Branch / address | OSM feature | Coordinates | Evidence and confidence |
| --- | --- | --- | --- | --- |
| madame-lan-bach-dang | Madame Lân, 4 Bạch Đằng | node/4352309392 | 16.0813554, 108.2229668 | OSM name + operator address; corner/nearest-road caveat. **High-medium.** |
| moc-quan-seafood | MỘC Quán Seafood, 26 Tô Hiến Thành | node/7064981285 | 16.0639457, 108.2414873 | OSM name, house number, street, cuisine and phone; operator contact page confirms CS1. **High.** |
| vietnom-local-eatery-da-nang | Vietnom Local Eatery, 95–97–99 Mai Thúc Lân | node/13165190395 | 16.047867, 108.2438751 | OSM name, 97 Mai Thúc Lân, website; operator gives 95–97–99. **High.** |
| banh-xeo-tom-nhay-co-ba | Bánh Xèo Tôm Nhảy Cô Ba, 248–250 Trưng Nữ Vương | node/6469566385 | 16.0545392, 108.2197591 | Named OSM restaurant on Trưng Nữ Vương; city tourism page confirms address. No OSM house number. **High-medium.** |
| bun-mam-ba-dong | Bún Mắm Bà Đông, 145 Huỳnh Thúc Kháng | node/6147117085 | 16.0574457, 108.2181871 | Named OSM restaurant on the correct street. Published addresses conflict, so the numbered door is not independently confirmed. **Medium.** |
| pho-bun-cha-ha-noi-xua | Phở, Bún Chả Hà Nội Xưa, 21 Ngô Thì Sĩ | way/1535565791 | 16.0469789, 108.2424376 | OSM restaurant way named “Hà Nội Xưa”; OSM address points for #14 and #39 bracket the way, consistent with 21 Ngô Thì Sĩ. No OSM house number. **Medium-high.** |
| quan-nhan-chao-vit | Quán Nhân – Cháo Vịt, 83 Phan Tứ | node/12606953537 | 16.0462457, 108.2455441 | OSM name, exact address and cuisine. **High.** |
| tinh-quan-tran-nhat-duat | Tỉnh Quán, 11 Trần Nhật Duật | node/10777150405 | 16.1006667, 108.2541354 | OSM name and exact address. **High.** |
| khong-vegan-phan-ton | KHONG Vegan Kitchen, 81 Phan Tôn | node/11521146169 | 16.0520249, 108.2439139 | OSM name and exact address. **High.** |
| si-dining-giang-chau | Si Dining, 1 Giang Châu 2 | node/13306417601 | 16.0302522, 108.2379864 | OSM name and exact address. **High.** |
| ca-phe-long-le-loi | Cà Phê Long, 123 Lê Lợi | node/729406734 | 16.0749597, 108.219974 | OSM name, exact address and coffee-shop category. **High.** |
| thai-market-tran-quoc-toan | Thai Market, 4 Trần Quốc Toản | node/5429167110 | 16.0661423, 108.2242408 | OSM name, exact address and operator website; operator branch list confirms 04 Trần Quốc Toản. **High.** |
| thai-market-binh-minh-5 | Thai Market, 43 Bình Minh 5 | node/6617189371 | 16.0552391, 108.2227388 | OSM name, exact address and cuisine; operator branch list confirms the address. **High.** |
| kurumi-my-da-dong | KURUMI, 17/22 Mỹ Đa Đông 12 | node/10310109109 | 16.0457151, 108.2478678 | OSM name, exact address, phone, website and hours; OSM check date 2026-11-21. Old An Thượng 37 node rejected. **High.** |
| roots-plant-based-tran-bach-dang | ROOTS, 266 Trần Bạch Đằng | node/10749874405 | 16.0486599, 108.2478755 | OSM name + operator website + phone. OSM address tag says 27; operator says 266. Identity is strong but the address tag conflicts. **High identity / medium address.** |
| ram-cuon-cai-di-hoa | Ram Cuốn Cải Dì Hoa, Kiệt 231 Lê Duẩn | node/6152681085 | 16.0686844, 108.2091895 | OSM name matches; OSM address K232/10 vs local listing K231/10. Same alley, conflicting number. **Medium-high.** |
| bep-cua-ngoai-le-quang-dao | Bếp Của Ngoại, 165–167 Lê Quang Đạo | node/12372807901 | 16.0507437, 108.2454772 | Named OSM restaurant; separate OSM address point for 165 Lê Quang Đạo about 7 m away. **High.** |
| irini-greek-ngo-thi-si | Irini, 41 Ngô Thì Sĩ | node/11659403469 | 16.0472955, 108.2432861 | OSM name + Greek cuisine; operator confirms 41 Ngô Thì Sĩ. Node is near the An Thượng 10 corner. **High-medium.** |
| adobo-mexican-grill | Adobo Mexican Grill, 23 An Thượng 2 | node/12177771169 | 16.0492816, 108.247395 | OSM name + Mexican cuisine on An Thượng 2. **High.** |
| loving-vegan-le-quang-dao | Loving Vegan, 61 Lê Quang Đạo | way/1208690134 | 16.0538574, 108.24453 | OSM name + operator phone + Facebook page on Lê Quang Đạo. **High.** |
| pizza-4ps-indochina | Pizza 4P’s, Indochina Riverside Building, 74 Bạch Đằng | node/11434545361 | 16.0698498, 108.2248855 | OSM name + pizza category; reverse geocoding gives Bạch Đằng 74; OSM address point/building at 74 Bạch Đằng is adjacent. Building/entrance pin. **High.** |
| cong-ca-phe-bach-dang | Cộng Cà Phê, 96 Bạch Đằng | node/4352240896 | 16.0690255, 108.2249712 | OSM name on Bạch Đằng; operator store page confirms the 96 Bạch Đằng branch. Operator lat/lng is internally inconsistent and was not used. **High.** |
| kin-kin-ba-huyen-thanh-quan | Kin Kin Thai Food, 59 Bà Huyện Thanh Quan | node/13373374201 | 16.043404, 108.24418 | OSM name, street, cuisine and hours; no OSM house number. **Medium-high.** |
| east-west-brewing-beachfront | East West Brewing, 1A Võ Nguyên Giáp | way/1387129802 | 16.0675915, 108.2460579 | OSM name and exact address. **High.** |
| the-roof-da-nang | The Roof, 3rd floor, 1A Võ Nguyên Giáp | way/1387129802 | 16.0675915, 108.2460579 | Same building as East West; operator states The Roof is on the 3rd floor above East West. Building/entrance pin, not the rooftop table. **High building identity / floor note required.** |
| gypsy-rooftop-dong-da | Gypsy Rooftop, 20 Đống Đa | node/6518732280 | 16.0825866, 108.2214313 | OSM address point for 20 Đống Đa (New Orient Hotel building); operator confirms 20 Đống Đa. Building/entrance pin for a rooftop venue. **Medium-high.** |
| yen-yakiniku-nguyen-van-thoai | Yen Yakiniku, 191 Nguyễn Văn Thoại | node/12167898650 | 16.0554313, 108.2429757 | OSM name, Japanese cuisine, near Nguyễn Văn Thoại/An Hải Đông 1; operator branch list confirms 191 Nguyễn Văn Thoại. No OSM house number; branch inferred from name, street and location. **Medium-high.** |
| thai-market-nguyen-van-thoai | Thai Market, 183 Nguyễn Văn Thoại | node/12169278141 | 16.0553408, 108.242657 | OSM name near Nguyễn Văn Thoại/An Hải Đông 1; operator branch list confirms 183 Nguyễn Văn Thoại. No OSM address tag; branch inferred by brand, location and elimination of the three other mapped Da Nang branches. **Medium.** |

## Listing corrections and corroboration

| Stable ID | Change | Evidence |
| --- | --- | --- |
| cong-ca-phe-bach-dang | Address changed from “96–98 Bạch Đằng” to the operator’s “96 Bạch Đằng”. | https://congcaphe.com/stores — operator store record gives 96 Bạch Đằng and the branch name. |
| ca-phe-muoi-hue-3 | Added reported opening hours: 254 Trần Phú branch open morning–22:00 daily. | https://caphemuoihue.com/lien-he/ — operator branch list. Exact opening time is not stated, so “morning” is retained. |
| madame-lan-bach-dang | Added `madamelan.vn` as an official source confirming 04 Bạch Đằng. | https://www.madamalan.vn/ |
| irini-greek-ngo-thi-si | Added `irini.vn` as an official source confirming 41 Ngô Thì Sĩ and the Greek restaurant identity. | https://irini.vn/ |
| thai-market-tran-quoc-toan | Re-checked the branch address against the operator list; no field change needed. | https://thaimarket.com.vn/chi-nhanh/ — “04 Trần Quốc Toản”. |
| thai-market-binh-minh-5 | Re-checked the branch address against the operator list; no field change needed. | https://thaimarket.com.vn/chi-nhanh/ — “43 Bình Minh 5, Hải Châu”. |
| yen-yakiniku-nguyen-van-thoai | Re-checked the branch address; operator confirms 191 Nguyễn Văn Thoại. | https://yenyakiniku.vn/chi-nhanh/ |
| the-roof-da-nang | Confirmed the 3rd-floor relationship to the 1A Võ Nguyên Giáp building. | https://www.theroofdanang.com/ — “3rd floor of 1A Vo Nguyen Giap, above East West Brewing”. |

No branch evidence was transferred between branches. In particular, Thai Market, Yen Yakiniku, Kin Kin and Cộng branch records retain separate addresses and separate coordinate evidence.

## Withheld coordinates and unresolved discrepancies

The remaining 42 records are intentionally unmapped. Reasons:

### Confirmed address, but no acceptable OSM feature

- `ca-phe-muoi-hue-3` — 254 Trần Phú confirmed by the operator; no OSM feature at that address. The nearby “Quan Muoi Muoi” node is a different business.
- `che-lien-hai-phong` — 175 Hải Phòng confirmed by existing operator/city sources; OSM’s “Chè Lien” node is on Đường 2 Tháng 9, and “Che Lien 387” is another branch.
- `bun-cha-thai-phien` — catalogue and delivery listing give 113B Thái Phiên; OSM has “bun cha ha noi 58 Thái phien” on the same street but a conflicting number. No branch pin accepted.
- `bo-ne-lan-huong` — OSM address point for 110 Nguyễn Chí Thanh exists, but OSM tags the building as residential and the existing regression test requires this record to remain unmapped. The address point was not promoted to a restaurant pin.
- `cao-lau-hoai-pho`, `banh-canh-yen`, `hu-tieu-co-ut`, `banh-loc-hue-ba-van`, `banh-cuon-nong-hoa`, `com-tam-trinh-nguyen-van-thoai`, `pho-bi-beo`, `pho-ga-trang-an-fpt`, `ctao-hai-chau`, `nic-food-ngu-hanh-son`, `tay-son-cuon-2-thang-9`, `ram-cuon-cai-ba-thanh`, `bun-thit-nuong-kim-anh-huynh-thuc-khang`, `chao-ngheu-o-hoen`, `moi-lau-nuong-nui-thanh`, `chay-an-lac-an-tu-cong-chua`, `two-ladies-kitchen`, `epic-vietnamese-bistro`, `la-vegan-an-thuong-24`, `nomad-kitchen-an-thuong-32`, `com-tam-kim-ngan-2`, `lu-noodle-nguyen-chi-thanh`, `vinh-hanh-hong-kong`, `pho-thin-tran-quoc-toan`, `namto-house-bach-dang`, `bep-hue-nguyen-van-thoai` — no reliable named OSM feature at the recorded branch address.

### Conflicting or ambiguous candidates

- `com-ga-lan` — OSM has generic “com ga” and “Quan Com Ga A.HAI” nodes near Phan Châu Trinh/Thái Phiên, not at 520 Trưng Nữ Vương.
- `dimsum-a-duc-phan-chau-trinh` — OSM “Mr Duc’s” is on Trần Quốc Toản, not 70 Phan Châu Trinh.
- `thia-go-phan-thuc-duyen` — two nearby OSM “Thia Go” nodes on Phan Thúc Duyện, no house number; duplicate/relocation ambiguity unresolved.
- `soul-savor-nguyen-van-thoai` — OSM address points are 72/17 and 72 Kiệt 72, not the recorded 72/21 unit.
- `bar-do-yeu-hoang-van-thu` — the OSM feature at 87 Hoàng Văn Thụ is a vegetarian restaurant, not the bar.

### Branch or tenant identity not resolvable from open data

- `yen-yakiniku-tran-quoc-toan`, `yen-yakiniku-binh-minh-6`, `yen-yakiniku-hoa-khanh` — operator addresses confirmed, but no acceptable OSM feature; the Hòa Khánh branch is a mall unit.
- `kin-kin-ton-that-dam`, `kin-kin-phan-chau-trinh` — OSM has Kin Kin features on other streets; no address match.
- `thai-market-vincom` — floor 4 tenant in Vincom Plaza Ngô Quyền; an OSM mall building is not an exact tenant pin. Building/entrance policy still needs review.
- `jeremys-kitchen-panoma` — shophouse unit in a tower complex; no exact OSM feature.

## Coordinate and source licensing

- **OpenStreetMap:** coordinates and feature metadata are derived from OpenStreetMap, © OpenStreetMap contributors, licensed under the Open Database License (ODbL) 1.0. See https://www.openstreetmap.org/copyright. The repository must retain attribution and comply with ODbL obligations for any derived database. Each stored coordinate records the individual OSM feature URL and check date in `coordinateSource`.
- **No bulk republication:** the raw Overpass/Nominatim extracts (POIs and address points) were kept outside the public repository. Only the individually reviewed features listed in this document were added to `data/places.json`.
- **Nominatim:** used for search/reverse geocoding only; results were not stored as a bulk dataset.
- **Operator and tourism pages:** used to confirm identity, address, hours and branch lists. Their coordinates were not republished. Where an operator’s own published latitude/longitude was internally inconsistent (Cộng Cà Phê) it was deliberately not used.
- **Google:** no Google Maps coordinates were scraped or republished. Existing Google Place IDs remain directions aids, not pin evidence.
- **Precision caveats:** building/entrance pins are labelled in `coordinateSource.note` for The Roof and Gypsy. The Roof is a third-floor venue above East West Brewing; Gypsy is a rooftop venue at the 20 Đống Đa building address. These pins guide arrival at the building, not the final table.

## Validation

- `uv run --python 3.12 python scripts/validate.py` → `Data integrity checks passed`.
- `uv run --python 3.12 python scripts/test_validate.py` → 19 tests passed.
- `node scripts/build.mjs` → built review site with 43 dishes, 90 places and 107 associations.
- `npx playwright test` → 189/189 browser tests passed across Chromium, Firefox and WebKit, including real map pins, directions, hotel-distance behaviour and branch grouping.
- Live OSM re-fetch of all 28 new features → 28/28 matched the stored coordinates within 0 m.

A local Windows checkout with `core.autocrlf=true` changes the vendored Leaflet JavaScript line endings and trips the SHA-256 integrity check in the Node unit suite. The committed Git blob hashes match the expected values (`20nQ…` for `leaflet.js`, `p4Nx…` for `leaflet.css`), and the browser suite passes when the local static test server serves the JavaScript with LF endings. CI checks out LF files on Linux; no repository line-ending change is part of this batch.

## Remaining work

1. Field or operator confirmation for the 42 withheld records, prioritising the beach/hotel corridors: Nguyễn Văn Thoại, An Thượng, Bạch Đằng, Trần Phú, Hải Phòng and the Hải Châu centre.
2. Resolve the specific conflicts above rather than importing the nearest plausible pin.
3. Review the product/contract policy for mall and multi-tenant building pins before adding Thai Market Vincom, Jeremy’s Kitchen and the Hòa Khánh Yen branch.
4. Add regression fixtures only when a new coordinate is accepted, so the existing draft-candidate protections remain intact.

## Consolidated acceptance disposition

The 48-position research snapshot above is preserved as evidence. The integration candidate holds the ROOTS and Dì Hoa coordinates pending confirmation of conflicting street/alley numbers. Their original candidate positions and evidence remain in the research table and the consolidated review. The combined candidate has 46 mapped records (26 new OSM points) and 44 unmapped. Thai Market Nguyễn Văn Thoại remains a qualified named-POI match, not an exact numbered entrance; the other branches have different addresses but are not all mapped. Shared-building destinations remain qualified. See [consolidated acceptance](CONSOLIDATED-ACCEPTANCE-2026-12-11.md).
