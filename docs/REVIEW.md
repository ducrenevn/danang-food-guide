# Independent review
Initial Claude review of 497500af: PASS WITH CONDITIONS. Reported validator pass and browser tests at 320/390/768/1280; identified publication gate, validation, taxonomy, delivery, map links, hotel privacy, search and formatting issues.
Corrections on same draft PR. Re-review only changed behaviour; no deployment or bulk content.
Run python3 scripts/validate.py and python3 -m unittest discover -s scripts -p 'test_*.py'; also run validator with -O. Test normal versus ?preview=1, retired filtering, accent-insensitive multiword search, category controls, clear, retry after failed fetch, keyboard, 320/390/768/1280 widths, XSS text handling, and no horizontal overflow. Inspect actual source and contract alignment.
Expected omissions: live map, real listings, join rendering, delivery links, images, favourites, offline build, final design. Report defects with evidence and severity. Do not merge or deploy.
