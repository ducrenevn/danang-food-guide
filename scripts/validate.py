"""Dependency-free validation; run from any directory."""
import json
import math
import re
import sys
import unicodedata
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*\Z")
DATE = re.compile(r"\d{4}-\d{2}-\d{2}\Z")


def validate(root=ROOT):
    errors = []

    def check(ok, where, message):
        if not ok:
            errors.append(f"{where}: {message}")
        return ok

    def read(name, expected):
        try:
            value = json.loads((root / "data" / (name + ".json")).read_text(encoding="utf-8"))
            if check(isinstance(value, expected), name, "wrong JSON shape"):
                return value
        except (OSError, ValueError) as exc:
            errors.append(f"{name}: {exc}")
        return expected()

    def string(value):
        return isinstance(value, str) and bool(value.strip())

    def day(value):
        if not isinstance(value, str) or not DATE.fullmatch(value):
            return False
        try:
            date.fromisoformat(value)
            return True
        except ValueError:
            return False

    def https(value, hosts=None):
        if not string(value) or any(c.isspace() for c in value):
            return False
        try:
            u = urlsplit(value)
            return (u.scheme == "https" and bool(u.hostname) and not u.username
                    and not u.password and u.port in (None, 443)
                    and (hosts is None or u.hostname in hosts))
        except ValueError:
            return False

    def nfc(value, where):
        if isinstance(value, str):
            check(unicodedata.is_normalized("NFC", value), where, "text must be NFC")
        elif isinstance(value, list):
            for i, item in enumerate(value):
                nfc(item, f"{where}[{i}]")
        elif isinstance(value, dict):
            for key, item in value.items():
                nfc(key, where)
                nfc(item, f"{where}.{key}")

    taxonomy = read("taxonomy", dict)
    keys = ("dishTypes", "regions", "mealTimes", "placeKinds", "cuisines", "areas",
            "experienceTypes", "recommendationTypes", "statuses", "drinkKinds")
    enums = {}
    for key in keys:
        values = taxonomy.get(key)
        valid = isinstance(values, list) and bool(values) and all(
            isinstance(v, str) and SLUG.fullmatch(v) for v in values)
        check(valid and len(set(values)) == len(values), "taxonomy." + key, "invalid or duplicate enum")
        enums[key] = set(values) if valid else set()
    check(enums["statuses"] == {"draft", "verified", "retired"}, "taxonomy", "invalid statuses")
    check(enums["placeKinds"] == {"food", "experience", "drinks"}, "taxonomy", "invalid place kinds")
    delivery_hosts = taxonomy.get("deliveryHosts")
    if not check(isinstance(delivery_hosts, dict), "taxonomy", "deliveryHosts must be object"):
        delivery_hosts = {}
    for platform, hosts in delivery_hosts.items():
        check(bool(SLUG.fullmatch(platform)) and isinstance(hosts, list) and bool(hosts)
              and all(isinstance(h, str) and re.fullmatch(r"[a-z0-9.-]+", h) for h in hosts),
              "taxonomy.deliveryHosts", "invalid platform or hosts")

    def enum(row, key, values, where):
        value = row.get(key)
        check(isinstance(value, str) and value in enums[values], where + "." + key, "unknown enum")

    def sources(row, where, required=False):
        items = row.get("sources", [])
        if not check(isinstance(items, list) and (not required or bool(items)), where, "invalid/missing sources"):
            return
        for item in items:
            check(isinstance(item, dict) and https(item.get("url")) and day(item.get("checkedAt")),
                  where, "source needs HTTPS URL and ISO date")
        if required or "verifiedAt" in row:
            check(day(row.get("verifiedAt")), where, "invalid/missing verifiedAt")

    def price(row, where):
        if "priceVnd" not in row:
            return
        p = row["priceVnd"]
        check(isinstance(p, dict) and all(type(p.get(k)) is int and p[k] >= 0 for k in ("min", "max"))
              and p["min"] <= p["max"] and string(p.get("unit")), where, "invalid price range/unit")

    def price_estimate(row, where):
        if "priceEstimateVnd" not in row:
            return
        p = row["priceEstimateVnd"]
        check(isinstance(p, dict)
              and all(type(p.get(k)) is int and p[k] > 0 for k in ("min", "max"))
              and p["min"] <= p["max"]
              and p.get("unit") in ("per person", "per bánh mì")
              and p.get("basis") == "owner estimate"
              and day(p.get("asOf")),
              where, "priceEstimateVnd needs positive integer bounds, unit, owner-estimate basis and ISO asOf date")

    def image(row, where):
        if "image" not in row:
            return
        img = row["image"]
        if not check(isinstance(img, dict), where, "image must be object"):
            return
        for k in ("path", "creator", "license", "attribution", "alt"):
            check(string(img.get(k)), where + ".image." + k, "required")
        path = img.get("path")
        if string(path):
            target = (root / path).resolve()
            check(target.is_relative_to((root / "images").resolve()) and target.is_file(),
                  where, "image path must exist within images/")
        if "sourceUrl" in img:
            check(https(img["sourceUrl"]), where, "invalid image source URL")

    indexes = {}
    brands = {}
    for name in ("dishes", "places"):
        index = {}
        for i, row in enumerate(read(name, list)):
            where = f"{name}[{i}]"
            nfc(row, where)
            if not check(isinstance(row, dict), where, "must be object"):
                continue
            for key in ("id", "name", "description"):
                check(string(row.get(key)), where + "." + key, "required text")
            slug = row.get("id")
            if check(isinstance(slug, str) and bool(SLUG.fullmatch(slug)), where, "invalid slug"):
                if check(slug not in index, where, "duplicate id"):
                    index[slug] = row
            enum(row, "status", "statuses", where)
            verified = row.get("status") == "verified"
            sources(row, where, verified)
            image(row, where)
            if "aliases" in row:
                aliases = row["aliases"]
                check(isinstance(aliases, list) and bool(aliases) and all(string(a) for a in aliases),
                      where + ".aliases", "expected nonempty text list or omit")
            if name == "dishes":
                check(string(row.get("englishName")), where, "englishName required")
                enum(row, "type", "dishTypes", where)
                enum(row, "region", "regions", where)
                if "drinkKind" in row:
                    enum(row, "drinkKind", "drinkKinds", where)
                    check(row.get("type") == "drink", where, "drinkKind applies only to drink dishes")
                meals = row.get("mealTimes")
                check(isinstance(meals, list) and bool(meals) and all(
                    isinstance(m, str) and m in enums["mealTimes"] for m in meals),
                    where, "invalid mealTimes")
            else:
                enum(row, "kind", "placeKinds", where)
                enum(row, "area", "areas", where)
                enum(row, "recommendationType", "recommendationTypes", where)
                if verified:
                    check(row.get("recommendationType") in ("personal", "researched"), where,
                          "verified places require personal or researched provenance")
                if "brandGroup" in row:
                    group = row["brandGroup"]
                    gw = where + ".brandGroup"
                    if check(isinstance(group, dict) and set(group) == {"id", "name"}, gw, "expected id and name"):
                        gid, gname = group.get("id"), group.get("name")
                        if check(isinstance(gid, str) and bool(SLUG.fullmatch(gid)) and string(gname), gw,
                                 "invalid group id or name"):
                            check(row.get("kind") in ("food", "drinks"), gw, "only dining/drinks concepts may be grouped")
                            identity = (gname, row.get("kind"))
                            check(brands.setdefault(gid, identity) == identity, gw, "inconsistent group name or kind")
                if row.get("kind") == "food":
                    enum(row, "cuisine", "cuisines", where)
                if row.get("kind") == "experience":
                    enum(row, "experienceType", "experienceTypes", where)
                if verified or "address" in row:
                    check(string(row.get("address")), where, "address required")
                for k in ("googlePlaceId", "openingHours", "deliverySearchName"):
                    if k in row:
                        check(string(row[k]), where + "." + k, "must be nonempty text")
                if "nameLang" in row:
                    check(row["nameLang"] in ("vi", "en", "ko", "ja", "zh", "th"), where, "invalid nameLang")
                if "coordinates" in row:
                    c = row["coordinates"]
                    def bound(key, lo, hi):
                        value = c.get(key)
                        return type(value) in (int, float) and math.isfinite(value) and lo <= value <= hi
                    check(isinstance(c, dict) and bound("lat", 15.5, 16.4) and bound("lng", 107.7, 109.0),
                          where, "coordinates outside review bounds")
                    provenance = row.get("coordinateSource")
                    check(isinstance(provenance, dict) and https(provenance.get("url"))
                          and day(provenance.get("checkedAt")) and string(provenance.get("note")),
                          where, "coordinateSource needs HTTPS URL, ISO date and provenance note")
                if "mapsUrl" in row:
                    check(https(row["mapsUrl"], {"google.com", "www.google.com", "maps.google.com", "maps.app.goo.gl"}),
                          where, "mapsUrl must be a Google Maps HTTPS URL")
                meals = row.get("mealTimes")
                check(isinstance(meals, list) and bool(meals) and all(
                    isinstance(m, str) and m in enums["mealTimes"] for m in meals),
                    where, "invalid mealTimes")
                for k in ("orderNote", "practicalNote", "allergyNote", "mealTimesBasis"):
                    if k in row:
                        check(string(row[k]), where + "." + k, "must be nonempty text")
                if "ownerFavourite" in row:
                    check(type(row["ownerFavourite"]) is bool, where, "ownerFavourite must be boolean")
                    if verified and row["ownerFavourite"] is True:
                        check(row.get("recommendationType") == "personal", where, "ownerFavourite requires personal provenance")
                check("navigationUrl" not in row and "deliveryLinks" not in row, where, "obsolete URL fields")
                delivery = row.get("delivery", [])
                if check(isinstance(delivery, list), where, "delivery must be list"):
                    for d in delivery:
                        if not check(isinstance(d, dict), where, "invalid delivery entry"):
                            continue
                        platform = d.get("platform")
                        hosts = delivery_hosts.get(platform) if isinstance(platform, str) else None
                        check(isinstance(hosts, list) and https(d.get("url"), hosts) and day(d.get("checkedAt")),
                              where, "invalid delivery platform/host/date")
                price(row, where)
                price_estimate(row, where)
        indexes[name] = index

    guidance = read("dish-guides", dict)
    nfc(guidance, "dish-guides")
    check(guidance.get("version") == 1, "dish-guides.version", "expected schema version 1")
    terms = guidance.get("terms")
    if not check(isinstance(terms, dict), "dish-guides.terms", "must be an object"):
        terms = {}
    for key, term in terms.items():
        where = "dish-guides.terms." + key
        check(bool(SLUG.fullmatch(key)), where, "invalid term id")
        if check(isinstance(term, dict), where, "must be an object"):
            check(string(term.get("vi")) and string(term.get("en")), where, "Vietnamese term and English translation required")
            if "note" in term:
                check(string(term["note"]), where, "invalid explanation")
    guides = guidance.get("dishes")
    if not check(isinstance(guides, dict), "dish-guides.dishes", "must be an object"):
        guides = {}
    def term_refs(values, where):
        return check(isinstance(values, list) and bool(values) and all(isinstance(v, str) and v in terms for v in values)
                     and len(set(values)) == len(values), where, "invalid or duplicate vocabulary reference")
    for key, guide in guides.items():
        where = "dish-guides.dishes." + key
        check(key in indexes["dishes"], where, "unknown dish")
        if not check(isinstance(guide, dict), where, "must be an object"):
            continue
        if "facts" in guide:
            f = guide["facts"]
            check(isinstance(f, dict) and bool(f) and len(f) <= 5 and all(string(k) and string(v) for k,v in f.items()), where, "expected up to five meaningful facts")
        for k in ("discoveryNote", "ingredientNote", "whereNote"):
            if k in guide:
                check(string(guide[k]), where + "." + k, "must be nonempty text")
        if "howTo" in guide:
            steps = guide["howTo"]
            check(isinstance(steps, list) and 2 <= len(steps) <= 6 and all(string(s) for s in steps), where + ".howTo", "expected 2–6 practical steps or omit")
        if "menu" in guide:
            menu = guide["menu"]
            if check(isinstance(menu, dict) and any(menu.get(k) for k in ("options","vocabulary","phrases")), where + ".menu", "empty or invalid menu"):
                if "intro" in menu:
                    check(string(menu["intro"]), where + ".menu.intro", "invalid menu introduction")
                if "vocabulary" in menu:
                    term_refs(menu["vocabulary"], where + ".menu.vocabulary")
                if "options" in menu:
                    options = menu["options"]
                    if check(isinstance(options, list) and bool(options), where + ".menu.options", "expected nonempty options"):
                        seen = set()
                        for option in options:
                            if not check(isinstance(option, dict) and string(option.get("label")), where, "invalid menu label"):
                                continue
                            label = option["label"].casefold()
                            check(label not in seen, where, "duplicate menu label")
                            seen.add(label)
                            term_refs(option.get("termIds"), where + ".menu.options")
                            if "note" in option:
                                check(string(option["note"]), where, "invalid menu explanation")
                            if "group" in option:
                                check(string(option["group"]), where + ".menu.options", "invalid menu group")
                        if any(isinstance(o, dict) and "group" in o for o in options):
                            labels = [o.get("group") for o in options if isinstance(o, dict)]
                            check(len(labels) == len(options) and all(string(v) for v in labels) and len(set(v for v in labels if isinstance(v, str))) >= 2,
                                  where + ".menu.options", "grouped menu requires a group on every option and at least two groups")
                if "phrases" in menu:
                    phrases = menu["phrases"]
                    check(isinstance(phrases, list) and bool(phrases) and all(isinstance(p, dict) and string(p.get("vi")) and string(p.get("en")) for p in phrases),
                          where + ".menu.phrases", "expected translated phrases")
        refs = guide.get("sources")
        check(isinstance(refs, list) and bool(refs) and all(isinstance(r, dict) and https(r.get("url")) and day(r.get("checkedAt")) for r in refs),
              where + ".sources", "guidance requires source URLs and review dates")

    pairs = set()
    for i, row in enumerate(read("dish-places", list)):
        where = f"dish-places[{i}]"
        nfc(row, where)
        if not check(isinstance(row, dict), where, "must be object"):
            continue
        dish, place = row.get("dishId"), row.get("placeId")
        if not check(isinstance(dish, str) and isinstance(place, str), where, "dishId/placeId required"):
            continue
        check(dish in indexes["dishes"], where, "unknown dish")
        p = indexes["places"].get(place, {})
        check(p.get("kind") == "food" or
              (p.get("kind") == "drinks" and indexes["dishes"].get(dish, {}).get("type") == "drink"),
              where, "joins require food places or drink dishes at drinks venues")
        pair = (dish, place)
        check(pair not in pairs, where, "duplicate pair")
        pairs.add(pair)
        d = indexes["dishes"].get(dish, {})
        public_dish = d.get("status") == "verified" or (dish == "bo-ne" and d.get("status") == "draft")
        sources(row, where, public_dish and p.get("status") == "verified")
        price(row, where)
    return errors


if __name__ == "__main__":
    errors = validate()
    if errors:
        print("\n".join(errors), file=sys.stderr)
        sys.exit(1)
    print("Data integrity checks passed")
