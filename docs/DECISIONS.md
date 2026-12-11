# Foundation review decisions

Historical foundation checkpoint. For current consolidated product direction and review criteria, read [Product principles](PRODUCT-PRINCIPLES.md). Later accepted map, CI, image, menu and release decisions supersede early deferrals; this file preserves the original decisions rather than restating current implementation.

- H1: default verified-only; explicit draft preview. Not a privacy boundary.
- H2: standard-library validator with explicit errors and adversarial unit tests.
- M1: controlled taxonomy separates dish type, region, meals; place kind, cuisine, area.
- M2: platform-specific delivery list and search-name fallback, link UI deferred.
- M3: generate Maps links during content pilot; no override for now.
- M4: remove specific guest hotel from current docs; public history is not rewritten. Public reference area only. No dates or guest identities.
- M5/M6: multiword search across metadata, formatted code.
- L1–L6: separate states, clear/retry, language, labels, taxonomy guard and debounced search.
- L7: small header adjustment; final design later.
- Unified places dataset; experience is a kind, not a duplicate schema.
- CI workflow, map library and offline export deferred; no new dependencies.
- Content pilot before extensive research; owner creative direction, independent review at checkpoints.
