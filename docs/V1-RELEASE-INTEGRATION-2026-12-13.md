# Taste Da Nang — v1 integration candidate (13 December 2026)

## Inputs and acceptance

- Published base: `c473fbfb33b518548abf3bb6582604bb22c84451`.
- PR #17, accepted engineering: `a27ca04a2f3a7d1e05e3ccdef737e8bf01374686`, exact-head CI 49061498132 (657 browser passes, 6 Firefox touch emulation skips, 45 Node and 20 Python tests). Sol independently accepted I1–I5 and startup checks; the last engineering commit was test-only.
- PR #19, coordinate cleanup: `4b95eb49b562fa0ba084877737cd521238a2c89c`. Reviewed exact data diff: all 90 IDs and non-coordinate fields unchanged; 26 existing OSM records identical; 12 independent OSM replacements and eight removals of unresolved pins. No non-OSM coordinate records remain. Research method and actual source evidence are reported by the author, not an independently repeated live venue survey. The Cô Sáu door-number caveat is retained (named OSM feature and street match, 389 vs 397); field-check before claiming door-level precision.
- Active catalogue: 50 dishes, 90 venues, 107 associations, 38 mapped records (37 distinct OSM feature URLs), 52 address-only. Existing photo and association blobs unchanged.

R1 disposition: active legacy coordinates have been replaced or withheld. All stored coordinates derive from OSM and the identifiable subset is publicly available under ODbL. Independently sourced editorial fields remain separate; record the actual property-level scope under the OSMF collective-database guidance rather than rely on a blanket numerical exemption. This is release data provenance acceptance, not legal advice or historical Git clearance. See data/README.md and the legacy provenance review.

## Integration-only adjustments

Both source branches are preserved as parents; their changes do not conflict. The application runtime from PR #17 and places.json from PR #19 are carried unchanged. Quê Xưa's shared-coordinate browser test now uses explicitly synthetic, request-intercepted coordinates **and** provenance, so it still covers six test pins, exact co-location and independent selection without republishing a withheld real pin. The new CI branch is included in the push workflow. Licensing documentation distinguishes record and unique-feature counts, permits other appropriately documented coordinate sources, and states the scope assessment and its limitations. No new culinary branch was available at integration time.

## Pending acceptance

- Run complete CI on this integration candidate, including data, unit, build, standalone export and all three browser engines. Resolve only actual integration regressions; do not reopen accepted product design.
- Check live publication settings and the generated static artifact boundary. The prior Pages deployment exposed source-tree docs and did not serve the generated robots.txt; the next release must not be assumed to serve dist merely because a build passed. Verify expected public data, attribution, navigation, maps, directions, responsive behavior and deployed exact commit. Public Git remains public.
- Merge/publish only after the integrated validation and publication boundary are accepted. No deployment performed by this integration branch.
- Continue optional map enrichment and culinary/editorial development separately; 100% pin coverage is not required.
