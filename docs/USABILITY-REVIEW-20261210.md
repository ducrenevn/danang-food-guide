# Usability correction pass — 10 December 2026

This note records the correction scope, acceptance criteria, and local/browser inspection for the returned usability review. The corresponding pull request records the exact tested commit, cross-browser CI outcome, and publication result.

- Prior live baseline: [`3b81c328d5f63655484f327bf4870a1e4d597421`](https://github.com/ducrenevn/danang-food-guide/commit/3b81c328d5f63655484f327bf4870a1e4d597421).
- Correction branch: `fix/guide-usability-20261210`.
- Existing app: <https://ducrenevn.github.io/danang-food-guide/pilot/>.
- Primary review sizes: 390 × 844 phone and 1366 × 768 laptop, with a narrow-phone regression check.

## Scope

Correct map visibility, map/list coordination, history, keyboard focus, and touch access before expanding food coverage. Preserve the accepted cleaner design, existing sources, and device-local saved/hotel model. This pass does not add restaurants, change image approvals, introduce a backend, or migrate hosting.

## Corrections

1. Keep the full selected marker clear of map controls, the preview, bottom navigation, and attribution. Keep the desktop preview clear of the map caption and status area.
2. Allow every mobile map-list row and its actions to scroll above the open compact preview, including the final result.
3. Number mapped places consistently in the map and list; identify the unpinned listing without a numeric pin badge. Preserve that agreement after filtering and sorting.
4. Reveal the selected row in the desktop list without unnecessarily scrolling the whole page or stealing pointer users' focus.
5. Make browser Back/Forward follow the visited dish/place/map sequence. A direct Show on map action should not insert an unwanted empty-map step.
6. Retain a map action for another restaurant reached through Map → Place → Dish → Place. Selecting it must update the correct pin and preview.
7. Restore focus to visible, meaningful controls after navigation and dismissal, including asynchronous first map load. Support Escape for the compact preview and hotel-placement step.
8. Separate modal Back and Map preview controls, enlarge small interactive targets, and clarify the hotel's external directions label. Add limited favicon/form-field hygiene and consistent provenance/image wording where appropriate.

## Preserved behavior

- **X closes all map overlays** and returns to the unobstructed map. **Map preview/collapse** returns from expanded detail to the compact preview. Fix lost focus without conflating those actions.
- **Dish heroes retain `object-fit: contain`** so the complete food image remains visible. Side space is an accepted presentation tradeoff; this pass does not restore cover-cropping.
- Clicking an already-visible pin, collapsing/closing details, and returning to the Map tab preserve the user's established viewport. A deliberate destination action may reveal a place without imposing repeated zoom changes.
- Directions remain explicit external actions. Hotel coordinates/names remain local and stay out of shared routes and copied shortlists.
- Search fields already have accessible names, and selects use enclosing labels. Adding `id`/`name` attributes is hygiene rather than evidence that those controls were unlabeled.

## Content baseline — unchanged

| Item | Count / treatment |
| --- | --- |
| Dish introductions | 20 |
| Visible places | 21: 5 personal picks and 16 researched suggestions |
| Sourced map positions | 20; the salt-coffee branch remains intentionally unpinned |
| Visible dish–place associations | 26 |
| Source-only candidate places | 2 drafts, excluded from the built guide and direct detail access |
| Dish illustrations | 20 representative AI-generated images in 40 responsive files |
| Image approvals | 4 prior approvals preserved; 16 new choices remain pending owner review |

## Release acceptance checklist

- [ ] Offscreen list selection exposes the complete selected marker clear of controls and overlays at both primary sizes; already-visible pin selection preserves the viewport.
- [ ] With a compact preview open, the last mobile result and its Directions action are fully visible and tappable after scrolling.
- [ ] Twenty mapped results have matching numbers; the unpinned listing has an address-only indicator. Filtering and all supported sorts preserve map/list agreement.
- [ ] Desktop marker selection reveals and highlights the matching list row without an unrelated page jump.
- [ ] Discover → dish → place → Show on map → details reverses through visited states in order. Forward, reload, direct links, and nested detail Back remain usable.
- [ ] Map place A → dish → place B can select B on the map; Close/collapse returns to the correct view and focus target.
- [ ] X, collapse, and Escape have distinct, predictable outcomes. Focus never settles on a hidden control or the document body after an interaction; cancelling hotel placement does not save a draft.
- [ ] Modal navigation and affected touch targets remain reachable and separated at 390px and a narrow phone width. No horizontal overflow or preview/attribution overlap appears on the laptop.
- [ ] Full dish images remain visible in their heroes, with persistent actions accessible and representative-image disclosure understandable.
- [ ] Counts, draft exclusions, provenance/price labels, saved-state persistence, hotel editing/removal, shared-link privacy, and map-failure list/directions behavior remain intact.
- [ ] Data/unit checks, static build, and targeted browser regressions complete successfully; phone/laptop screenshots are inspected before recording acceptance.

## Local and visual validation

- Normal and optimized Python data validation pass, with 12 Python and 29 Node regression tests passing. The static build and standalone HTML export complete successfully.
- In the managed 390px phone preview, selecting Golden Dragon reveals the complete pin clear of the zoom control and preview. At the end of the list, its complete row and Directions action remain above the open preview and pass the browser hit check.
- At 320px, the modal's Back, Map preview, and Close controls remain separate. Their measured targets are 64×44, 97×44, and 44×44 pixels, with at least 10px between adjacent controls. X closes both overlays and restores focus to the selected map pin.
- Dish heroes retain their complete image with `contain`; the immediate representative-AI-image caption is visible below the hero.
- In the laptop preview, the compact sheet stays inside the map, above attribution and the caption. The selected final result is visible inside the list pane.
- Independent static review identified filter-driven focus restoration interfering with typing. Filter updates now explicitly preserve the initiating input/select/chip focus; dedicated browser regressions cover typing, Backspace, food filters, and area changes.

The cross-browser suite includes the original browsing, saved/hotel, failure, and responsive checks plus targeted map/navigation regressions. CI results and the exact released commit belong in the pull request's release record; this document alone is not publication evidence.
