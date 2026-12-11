# Selective menu guide organization
Date: 2026-12-11. Owner direction: long dish menus should be individually organized without excessive complexity.

This decision is part of the enduring [product principles — menu guidance](PRODUCT-PRINCIPLES.md#3-menu-guidance-is-a-product-differentiator). Judge groups by actual ordering choices, not a rigid quota.

## Product approach
Use existing Menu guide tab, no additional tabs or separate dish records. Five substantial menus receive editorial categories: Phở (beef, chicken, mixed beef/house specials), Cơm tấm (classic plates, counter choices, full combinations/specials), Bún bò Huế (meats, other toppings, mixed/special), Cháo (meat, seafood/eel, other styles), Chè (fruit/jelly, beans/sesame, mixed). All categories are visible as compact native details summaries with counts; initially closed, independently expandable and keyboard accessible. Preserve every existing option, term translation, ingredient note, copied label and source. Group titles are navigational labels, not extra menu offerings. Short menus stay flat with the previous More menu options fallback. Long lists of words (>6) or phrases (>3) get separate disclosures.

Optional menu.intro and option.group presentation metadata stay within existing guidance version 1. Every grouped option must have a nonempty group and at least two distinct groups must exist. No changes to dish IDs, restaurant associations, search matching, prices, map, imagery or public projection. Grouping does not establish that a restaurant offers an item. Existing source evidence unchanged. No new culinary facts or venue claims introduced.

## Later addendum (visitor-experience branch)

The chè menu now has ten options in four groups (khúc bạch, bưởi and chuối nướng were added; the original seven remain). Short drink guides use flat menus or two to three groups. See [VISITOR-EXPERIENCE-IMPROVEMENTS-2026-12-11.md](VISITOR-EXPERIENCE-IMPROVEMENTS-2026-12-11.md).

## Verification
All 52 original options across the five guides retained (14 + 15 + 8 + 8 + 7); with three additional chè options, these five now total 55. Browser checks cover groups, counts, native keyboard expansion, copy fallback, compact mobile/desktop widths and unchanged simple menus. Validator checks reject partial/invalid grouping. CI now includes existing release branch. Release is an incremental working-edition change; previous release 92856275bb34747cb074bc44cdc998a56012f889 is rollback checkpoint. CI result and hosted verification must be checked separately.
