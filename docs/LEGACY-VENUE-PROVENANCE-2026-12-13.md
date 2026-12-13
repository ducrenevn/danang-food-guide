# Legacy venue coordinate provenance — 13 December 2026

**Scope:** the 20 legacy restaurant pins identified in issue #18. This review independently verified or replaced each coordinate with an OpenStreetMap feature, or removed the pin while retaining the restaurant, address, listing sources and Directions. No new venues, dishes, joins, imagery, runtime, provider or hosting changes are part of this review.

## Method

- Base release: `c473fbf` (`feat/guide-foundation`), 90 physical places, 46 pins (26 OSM-derived and 20 legacy), 44 address-only.
- Live OpenStreetMap data was queried on 2026-12-13 through Nominatim search and Overpass API. The initial Overpass response reported a base timestamp of 2026-12-13T04:18:31Z; accepted features were re-fetched from the OSM API before their coordinates were stored.
- Each legacy record was searched independently by its branch name and address. Candidate features were inspected for name, cuisine/category, street, house number and location. Individual feature metadata was re-fetched from the OSM API before a coordinate was stored.
- The old point was not reverse-geocoded to manufacture a match. MICHELIN map links, tourism-site map variables and owner-supplied Google links were not treated as independent coordinate evidence.
- Google Maps coordinates were not scraped or republished. Existing Google Place IDs and ordinary Google directions links are unchanged.
- Building, entrance, market-area and rooftop pins are labelled in `coordinateSource.note`.

## Coverage

| Measure | Before | After |
| --- | --- | --- |
| Physical places | 90 | 90 |
| With coordinates | 46 | 38 |
| OSM-derived coordinate records | 26 | 38 |
| Legacy/non-OSM coordinate records | 20 | 0 |
| Address-only records | 44 | 52 |
| Independent pins accepted in this review | — | 12 |
| Legacy pins withheld | — | 8 |

The 26 existing OSM-derived records were retained unchanged. The 12 accepted legacy records are now OSM-derived; the 8 withheld records keep their address and Directions but have no `coordinates` or `coordinateSource` fields.

## Accepted replacements

| Stable ID | Branch / address | OSM feature | Coordinates | Evidence and note |
| --- | --- | --- | --- | --- |
| `co-sau` | Mỳ Quảng Cô Sáu, 397 Trần Hưng Đạo | [node/12337003901](https://www.openstreetmap.org/node/12337003901) | 16.0661233, 108.229693 | OSM restaurant name and street match. OSM address tag says 389 while the published listing says 397; the identity is strong and the door-number discrepancy is retained as a listing caveat. |
| `mi-quang-1a` | Mì Quảng 1A, 1A Hải Phòng | [node/4430077491](https://www.openstreetmap.org/node/4430077491) | 16.0723814, 108.2191279 | OSM restaurant name and Hải Phòng street match; OSM has no house number. |
| `ba-duong` | Bánh Xèo Bà Dưỡng, 280/23 Hoàng Diệu | [node/4541527689](https://www.openstreetmap.org/node/4541527689) | 16.0588034, 108.2160349 | OSM restaurant name and exact address "23 Kiệt 280 Hoàng Diệu". This is the alley branch, not the older nearby "Ba Duong Banh Xeo" node. |
| `ba-hoa` | Bún Chả Cá Bà Hoa, 27 Lê Hồng Phong | [node/12372824403](https://www.openstreetmap.org/node/12372824403) | 16.0639276, 108.2214957 | OSM restaurant name matches. OSM has no address tag; the published listing gives 27 Lê Hồng Phong. |
| `pho-thin` | Phở Thìn 13 Lò Đúc, 102 Nguyễn Văn Thoại | [node/13371161201](https://www.openstreetmap.org/node/13371161201) | 16.054737, 108.2410262 | OSM name "Pho Tin - 13 Lò Dúc" on Nguyễn Văn Thoại; OSM has no house number. The published listing gives 102 Nguyễn Văn Thoại. |
| `nha-viet-ha-chuong` | Bánh mì & Coffee NHÀ VIỆT, 4 Hà Chương | [node/10855442410](https://www.openstreetmap.org/node/10855442410) | 16.0654095, 108.2448713 | OSM restaurant name matches. OSM has no address tag; the owner listing gives 4 Hà Chương. Street-level pin near the OSM address point for 4 Hà Chương. |
| `ba-hung-nguyen-van-thoai` | Ba Hưng Bakery, 47 Nguyễn Văn Thoại | [node/5276547122](https://www.openstreetmap.org/node/5276547122) | 16.0538831, 108.2377184 | OSM bakery name and exact address 47 Nguyễn Văn Thoại. |
| `dong-tien-nguyen-cong-tru` | Đồng Tiến Bakery, 147 Nguyễn Công Trứ | [node/14335385440](https://www.openstreetmap.org/node/14335385440) | 16.067449, 108.233602 | OSM bakery name and exact address 147 Nguyễn Công Trứ. The previous owner pin was about 200 m east of this feature. |
| `bun-cha-ca-hon` | Bún Chả Cá Hờn, 113/03 Nguyễn Chí Thanh | [node/12350543701](https://www.openstreetmap.org/node/12350543701) | 16.0740827, 108.2212407 | OSM restaurant name and address 3 Kiệt 113 Nguyễn Chí Thanh, matching the published 113/03 alley address. |
| `nam-danh` | Năm Đảnh, 139/59/38 Trần Quang Khải | [node/7141021585](https://www.openstreetmap.org/node/7141021585) | 16.102266, 108.2534494 | OSM restaurant "Nam Danh" with address 139/59/38 Trần Quang Khải, matching the published address. The older "Hải sản Năm Đảnh" node at K139/H59/38 is not used; the stored node has the matching address and is closest to the legacy point. |
| `bac-my-an-market` | Chợ Bắc Mỹ An, 25 Nguyễn Bá Lân | [way/118614280](https://www.openstreetmap.org/way/118614280) | 16.0416775, 108.2424764 | OSM marketplace polygon "Chợ Bắc Mỹ An". Polygon centre used for the market area, not a particular stall. |
| `golden-dragon` | Golden Dragon, Tầng 2, Grand Mercure Danang, Lô A1 Đảo Xanh | [node/7253556386](https://www.openstreetmap.org/node/7253556386) | 16.0483659, 108.2268229 | OSM restaurant "Golden dragon" on Đảo Xanh 1. Building-level pin for the Grand Mercure complex, not the second-floor dining room. |

## Withheld pins

These records retain their stable IDs, names, addresses, listing sources, dish associations and Directions. Their `coordinates` and `coordinateSource` fields were removed because no acceptable independent feature was found at the recorded branch address.

| Stable ID | Branch / address | Reason | Retained listing evidence |
| --- | --- | --- | --- |
| `ba-be` | Bánh Bèo Bà Bé, 100 Hoàng Văn Thụ | No OSM feature at 100 Hoàng Văn Thụ. The only OSM "Bà Bé" food feature is "Xôi gà Bà Bé" at 27 Ngô Gia Tự, a different business. | Tourism and delivery listings remain in `sources`; Google Place ID remains a directions aid. |
| `anh-quan-loseby` | Anh Quân Bakery, 69 Loseby | No OSM bakery or named feature at 69 Loseby. The owner-supplied Google link alone is not independent coordinate evidence. | Owner Google link remains a listing/`mapsUrl` aid; ordinary Directions remain. |
| `que-xua` | Quê Xưa (Hòa Cường), 165–167 Núi Thành | No OSM feature matching the branch name or address. | MICHELIN listing remains in `sources`; ordinary Directions remain. |
| `ba-thuong` | Bún Bò Huế Bà Thương, 23 Trần Quốc Toản | No OSM feature matching the branch name or address. | MICHELIN listing remains in `sources`; ordinary Directions remain. |
| `le-gia-khang` | Lê Gia Khang (Ngũ Hành Sơn), 19 Lê Quang Đạo | No OSM feature matching the branch name or address. | MICHELIN listing remains in `sources`; ordinary Directions remain. |
| `banh-beo-banh-dap` | Bánh Bèo – Bánh Đập, 251 Phan Châu Trinh | No OSM feature matching the branch name or address. | MICHELIN listing remains in `sources`; ordinary Directions remain. |
| `ba-vui` | Bà Vui, 55 Lê Hồng Phong | No OSM feature matching the branch name or address. | MICHELIN listing remains in `sources`; ordinary Directions remain. |
| `veteran` | Veteran (Dương Đình Nghệ), 8 Dương Đình Nghệ | No OSM feature matching the branch name or address. Operator and tourism pages confirm the listing, but not an independent coordinate. | Operator and tourism listings remain in `sources`; ordinary Directions remain. |

## Licensing and attribution

- OpenStreetMap coordinate fields and feature metadata are © OpenStreetMap contributors and available under the Open Database License (ODbL) 1.0. See https://www.openstreetmap.org/copyright.
- The cumulative OSM-derived subset has 38 venue coordinate records, representing 37 distinct feature URLs (one building shared by East West and The Roof): 26 records retained from earlier location work and 12 accepted here. The selection is non-systematic and qualitative; each feature was reviewed individually. No bulk extract is retained in the repository.
- The OSMF substantial guideline treats fewer than 100 features as insubstantial. The 37 distinct retained features are below that threshold, but repeated extractions count together; retained counts alone cannot establish the treatment of all discovery queries. The qualitative method is documented and ODbL attribution and availability are retained without depending on a numerical exemption.
- Nominatim and Overpass were used for search and candidate discovery only. Raw responses were kept outside the repository and are not republished.
- Operator, tourism and MICHELIN pages were used to confirm identity, address and listing details. Their map links or embedded coordinates were not republished.
- No Google Maps coordinates were extracted or republished. Google Place IDs and `mapsUrl` values remain directions aids only.
- Visible map attribution "© OpenStreetMap contributors" is retained. Cumulative reuse and attribution details are in [data/README.md](../data/README.md).

## Validation

Run from the repository root on 2026-12-13:

| Check | Result |
| --- | --- |
| `uv run --python 3.12 python scripts/validate.py` | `Data integrity checks passed` |
| `uv run --python 3.12 python -O scripts/validate.py` | `Data integrity checks passed` |
| `uv run --python 3.12 python scripts/test_validate.py` | 20 tests passed |
| `node --test tests/*.test.cjs` | 39 tests passed |
| `node scripts/build.mjs` | Built review site with 50 dishes, 90 places and 107 associations; no deployment |
| `npx playwright test --workers=1` | 258/258 browser tests passed across Chromium, Firefox and WebKit |

The default three-worker browser run produced intermittent loading-screen timeouts that were not reproducible serially; the complete suite passed with one worker. The vendored Leaflet runtime is checked byte-for-byte by `tests/map-hotel.test.cjs`, and the committed blobs match the expected integrity values (`.gitattributes` marks `pilot/vendor/**` as `-text`).

## Remaining work

- Field or operator confirmation for the 8 withheld branches. A pin may be added later only when an independent source supports it.
- Optional subsequent editorial work may add pins for some of the 52 address-only records. Full pin coverage is not a release requirement, and a missing pin is not a reason to remove a restaurant.
