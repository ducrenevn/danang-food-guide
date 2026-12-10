# Dish card alignment · 10 December 2026

Owner screenshot showed top gaps above some photographs and mismatched title heights in the same mobile grid row, despite equal outer card heights. The existing full-height block button allowed vertical centring of its intrinsic content. Use explicit top-aligned column flex layout in grid cards; retain the 4:3 photo frame and let the copy area expand naturally with the place count anchored at the bottom. No fixed text heights, truncation, image changes, changes to list-view geometry or detail modal changes. Outer heights remain equal per row rather than forcing every row to the same height.

Regression tests measure actual image top/bottom, title top, row height, footer bottom, and clipping at 320, 390, 768 and 1366px. Additional coverage exercises Saved, a failed image and switching between horizontal list and grid modes. All data and photograph assets remain unchanged.
