# Dish-intention refinement · 10 December 2026

## Product decision
Keep the balanced hero, but default to Discover. Where to eat only appears when there is a verified linked place. Menu guide and How to eat only appear for curated content. Tab state is stored per history entry, not a new route or private storage. The persistent Find a place action opens the recommendations tab; compact rows omit repeated dish illustrations and use existing association notes. The hotel sort appears when a hotel is set and there is more than one place. Menu options can be copied, with fallback and translations; long option lists disclose more on demand. The tab strip stays accessible when scrolling.

## Content pass
20 existing dishes receive selective discovery facts; 9 receive menu guidance and 8 receive practical eating steps. 49 reusable terms. General guidance draws on the existing dish descriptions, tips, source records and targeted culinary/menu references recorded per dish. It is not an exhaustive vocabulary, a verified merchant menu, an allergy guarantee, or a promise of availability. Newly added descriptions and translations should receive local editorial review during the content phase. No restaurants, dishes, photo records or assets were added or changed. All photos and earlier navigation/map corrections remain.

## Validation
Added schema validation and responsive, adaptive-tab, copy, focus, history, fallback browser tests; updated prior journeys to deliberately enter Where to eat. Live branch stays unchanged until checks and review.

## Pre-release reference review
The first full run passed 13 Python, 29 JavaScript, and 129 browser checks on `5b28cdd483a83abc2c1908d9d01f451e01462fb6`. Before release, newly introduced reference URLs were checked through public search and accessible page text. Unconfirmed additional references were removed or replaced with relevant retrievable sources (Vietnam Tourism, PhoGuide, Michelin, local Mì Quảng coverage and Vietlingo). Existing catalogue references were retained; these links supply background, not line-by-line verification of each general culinary statement. No translations, food facts, menu options, steps, runtime or assets changed in this reference-only pass. Local editorial review of the guidance is still recommended.

## Follow-up: stable tab baseline
Discover and Where to eat are always the two standard tabs for dishes. Unlisted dishes show a calm, honest recommendation-pending state in Where to eat, without a zero count or invented listings. The main action can still enter and leave that section. Menu guide and How to eat remain conditional. A future single-section layout renders its content directly without a tab bar. Food guidance, menu options, photography and existing place associations are unchanged; broader ordering coverage is deferred to the planned content pass.

## Follow-up: quieter image and source disclosure
The photo carries a small AI illustration / image credit label with an accessible info popup. The popup preserves the representative-image disclaimer, creator and any external credit links, explicitly distinguishing linked dish imagery from actual restaurant photography. Escape closes the popup before the detail dialog; outside pointer actions dismiss it without stealing focus. The duplicate image disclosure at the bottom is removed. Dish panels share one restrained Sources and notes accordion; restaurant provenance uses the same visual treatment. All original source records, images and content remain unchanged. Regression checks cover popup positioning, dismissal, and reference disclosure on narrow phones and desktop.
