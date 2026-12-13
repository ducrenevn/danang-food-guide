# Compact recommendation layout — 2026-12-13

Branch `feat/compact-recommendation-layout-20261213`, based on the published `feat/guide-foundation` (`70892cb`). Scope: the dish **Where to eat** recommendations and the **Places** view. No catalogue, data, coordinate, image, provider or hosting change. The embedded dish map's own list (`map-place-row`) is unchanged.

## Measured result

Average card height in CSS pixels, from rendered pages (dish: Phở, Where to eat; Places: the first top-level rows).

| View | Measure | 1366×768 | 390×844 | 320×640 |
|---|---|---|---|---|
| Dish recommendations | first three cards, before | 174 | 187 | 198 |
| | first three cards, after | 125 (−28%) | 149 (−20%) | 165 (−17%) |
| | first six cards, before → after | 182 → 129 (−29%) | 201 → 158 (−21%) | 217 → 185 (−15%) |
| Places | first three rows, before | 213 | 224 | 229 |
| | first three rows, after | 149 (−30%) | 162 (−28%) | 168 (−27%) |

The 30–40% target is met on desktop for both views and is close to it for Places on every size. It is not met for dish recommendations on phones. The reasons are listed under Limitations.

## Finding dispositions

| Brief item | Disposition |
|---|---|
| Reduce vertical space by about 30–40% | **Partly met.** Places −27% to −30%; dish recommendations −28% at 1366 px, −20% at 390 px, −17% at 320 px (first three cards). |
| Prioritise the restaurant name; make provenance smaller and secondary | **Done.** The name is the strongest line (0.98rem, bold). The provenance label (`RESEARCHED SUGGESTION`, `PERSONAL PICK`) is 0.6rem, muted, on the same line as the area. |
| Save heart to the upper-right corner | **Done** on dish recommendations and Places rows. The button is a 44px target; the visible circle is 36px and sits at the corner. |
| Directions and City map quieter and more compact | **Done.** The buttons are transparent with a thin outline and 36px visible height. Their hit areas extend 4px above and below to 44px, so the tap target is unchanged. |
| Combine area and address where space permits | **Done** for branches and address-only places. They read `Area · Address` on one line that wraps when needed. Pinned single places keep the area only, as before. |
| Simplify repeated introductory text | **Done.** The count line no longer repeats "Personal picks and researched suggestions are labelled separately." The labels on each card already show this. The "without a map pin yet" note is kept. |
| Remove the redundant "Where to try" heading | **Done, with the heading kept for assistive technology.** It is visually hidden (`visually-hidden`), so screen readers still announce the section. |
| Move the dish-level Save into the dialog header beside Close | **Done.** The Save is an icon-only 44px button immediately left of Close, with the same accessible name, `Save: <dish>`. The footer keeps only the primary action. Place details keep their footer Save. |
| Apply consistently to Places view | **Done** for Places rows, which share the same row renderer. The embedded map list was not changed: it is a separate component, and changing it is a follow-up. |
| Preserve identity, touch targets, keyboard order, map behaviour, catalogue information | **Preserved.** Every catalogue field still renders: description, price, distance, order note, branch address. Tab order within a card is unchanged: open, Directions, City map, Save. Touch targets stay 44px. |

## Tests

New file `tests/browser/compact-recommendations.spec.cjs`, at 1366×768, 390×844 and 320×640, on all three engines (90 cases):

- average height of the first three dish cards and the first three Places rows, against thresholds set just above the measured values (165/180/190 px dish; 185/200/205 px Places);
- Save in the upper-right corner, and the name and area text do not run under it (measured on the text extent, not the element box);
- provenance and area share a line on 390 px and wider; at 320 px the area wraps beneath the label, which is intended;
- branch address is in the area line and kept;
- the "Where to try" heading is visually hidden but present;
- the summary no longer repeats the label explanation;
- the dish Save is in the header beside Close, aria-pressed toggles, and the footer has no duplicate;
- Save is 44×44; the route buttons' visible height is at most 38px and a press 2px above their visible edge still hits them;
- Directions still opens the Google Maps destination, and a row still opens its detail.

Against the published base (`70892cb`), 27 of the 30 Chromium cases fail and the 3 that pass are the behaviour checks, as intended.

Two existing assertions were updated to the new design, not weakened:

- `stabilization.spec.cjs`, "I1 Where to eat opens…": the first-content check measures the summary line, because the visible heading has moved out of the layout.
- `stabilization.spec.cjs`, "Where to eat gives the footer room…": checks the header Save (`#detail-save .save`) rather than the footer label.

## Validation

- `validate.py` in both modes, 20 Python tests, 45 Node tests, `npm run build` and `npm run review`: all pass.
- Full Playwright suite on Windows, Chromium, Firefox and WebKit: 747 passed, 6 skipped (touch cases on Firefox, which Playwright cannot emulate).
- Linux Chromium and Firefox in WSL, matching CI's fonts: 496 passed, 6 skipped. Linux WebKit cannot run locally; CI covers it.

## Limitations

- **Phone reduction is smaller than desktop.** At 320 px the provenance label and area wrap onto two lines, and the description keeps its full text, so the card keeps its height. Average reduction is 15–21% on phones for dish recommendations.
- **The footer Save label is gone.** The dish Save is now a heart icon in the header. It has the same accessible name, but its visible text "Save" is no longer shown. That is the trade-off of the header placement.
- **Embedded map list is unchanged.** Its rows are a separate component. Applying the compact design there would be a follow-up.
- **Pre-existing:** at 320 px the "Where to eat (9)" tab label wraps to two lines. It was not changed here.
- **Fixed on the way:** at 320 px the City map button used to break onto two lines ("City / map"). On one line now, because the button is smaller and the row has room.

## Screenshots

Full dish dialog on Where to eat (header, tabs, list and footer), Phở, no saved hotel, with the tile provider stubbed. Before is the published base; after is this branch. The dialog height is fixed by the viewport, so the gain shows in the body: the list area is 44px taller at all three sizes, because the footer shrinks from about 70px to about 25px.

- `docs/review/compact-recommendations/before-dialog-<size>.png`
- `docs/review/compact-recommendations/after-dialog-<size>.png`

Sizes: 1366×768, 390×844, 320×640.

## Visual review fix

At 320px the dialog header hides the dish name (the eyebrow is hidden at 360px and below). Hiding the "Where to try" heading there left the tab with no visible dish name, so at 360px and below the heading is shown again. Wider screens keep it visually hidden. A test covers both cases.
