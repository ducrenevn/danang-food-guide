# Independent review
Initial Claude review of 497500af: PASS WITH CONDITIONS. Reported validator pass and browser tests at 320/390/768/1280; identified publication gate, validation, taxonomy, delivery, map links, hotel privacy, search and formatting issues.
Corrections on same draft PR. Re-review only changed behaviour; no deployment or bulk content.
Run python3 scripts/validate.py and python3 -m unittest discover -s scripts -p 'test_*.py'; also run validator with -O. Test normal versus ?preview=1, retired filtering, accent-insensitive multiword search, category controls, clear, retry after failed fetch, keyboard, 320/390/768/1280 widths, XSS text handling, and no horizontal overflow. Inspect actual source and contract alignment.
Expected omissions: live map, real listings, join rendering, delivery links, images, favourites, offline build, final design. Report defects with evidence and severity. Do not merge or deploy.

## Integrated pilot review — checkpoint 5668145
Claude reported PASS WITH CONDITIONS, 10 viewports without horizontal overflow, validator (normal and optimized) and 7 unit tests passing. External live resources and actual mobile browser handoff were not verified. Priority correction IDs: H1 WebGL fallback, H2 CDN blocks Discover, H3 history; M1 Enter, M2 pin/sheet overlap, M3 non-colour selection, M4 dish/place/map connection, M8a branch delivery, M9 visitor labels; L1 search, L2 stale history event, L3 saved focus, L9 attribution. Pilot 05.0 first pass implements H1/H2/M1/M3/M5/L9/L11 changes; no claim of test acceptance until rerun. H3/L2 should be implemented together. Photography can proceed in parallel, isolated branch. Do not merge or release to visitors yet.

Pilot 05.1: H3/L2, M2/M4/M9, L1/L3/L6/L7/L8/L14, M7 partial implemented; M8a questionable link removed pending verification. Runtime tests required, especially history and map sheet transitions. No real coordinates changed.

Pilot 05.2 adds local hotel orientation, distinct yellow marker and verified-pin-only distances. Verify storage blocked, reload/edit/remove, map failure, invalid coordinates, mobile interaction, and no data export. No visitor launch.
