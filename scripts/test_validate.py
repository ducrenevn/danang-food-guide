import json
import shutil
import tempfile
import unittest
from pathlib import Path
from validate import ROOT, validate


class ValidationTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        shutil.copytree(ROOT / "data", self.root / "data")

    def mutate(self, name, change):
        path = self.root / "data" / (name + ".json")
        data = json.loads(path.read_text(encoding="utf-8"))
        change(data)
        path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")

    def test_valid(self):
        self.assertEqual(validate(self.root), [])

    def test_guidance_rejects_unknown_terms_and_empty_sections(self):
        for patch in (
            {"menu":{"options":[{"label":"Test","termIds":["not-a-term"]}]}},
            {"menu":{}},
            {"howTo":["Only one step"]},
            {"sources":[]},
        ):
            with self.subTest(patch=patch):
                self.mutate("dish-guides", lambda d: d["dishes"]["mi-quang"].update(patch))
                self.assertTrue(any("dish-guides" in e for e in validate(self.root)))

    def test_drink_kind_and_where_note_are_optional_but_validated(self):
        self.assertEqual(validate(self.root), [])
        self.mutate("dishes", lambda rows: rows[0].update(drinkKind="everyday"))
        self.assertTrue(any("drinkKind applies only" in e for e in validate(self.root)))
        self.mutate("dishes", lambda rows: rows[0].update(drinkKind="mystery"))
        self.assertTrue(any("unknown enum" in e for e in validate(self.root)))
        self.mutate("dish-guides", lambda d: d["dishes"]["nuoc-mia"].update(whereNote=" "))
        self.assertTrue(any("whereNote" in e for e in validate(self.root)))

    def test_menu_grouping_optional_and_consistent(self):
        self.assertEqual(validate(self.root), [])
        def partial(g):
            g["dishes"]["pho-bo"]["menu"]["options"][0].pop("group")
        self.mutate("dish-guides", partial)
        self.assertTrue(any("grouped menu" in e for e in validate(self.root)))

    def test_menu_grouping_rejects_invalid_labels_and_intro(self):
        def invalid(g):
            menu = g["dishes"]["pho-bo"]["menu"]
            menu["options"][0]["group"] = []
            menu["intro"] = ""
        self.mutate("dish-guides", invalid)
        errors = validate(self.root)
        self.assertTrue(any("invalid menu group" in e for e in errors))
        self.assertTrue(any("invalid menu introduction" in e for e in errors))

    def test_brand_group_optional_and_consistent(self):
        self.mutate("places", lambda rows: [r.update(brandGroup={"id":"test-brand","name":"Test brand"}) for r in rows[:2]])
        self.assertEqual(validate(self.root), [])
        self.mutate("places", lambda rows: rows[1]["brandGroup"].update(name="Different concept"))
        self.assertTrue(any("brandGroup" in e for e in validate(self.root)))

    def test_invalid_brand_group(self):
        for value in (None, {"id":"Bad slug","name":"Brand"}, {"id":"brand","name":""},
                      {"id":"brand","name":"Brand","personal":True}):
            with self.subTest(value=value):
                self.mutate("places", lambda rows: rows[0].update(brandGroup=value))
                self.assertTrue(any("brandGroup" in e for e in validate(self.root)))

    def test_drinks_venue_without_join_and_drink_join(self):
        def add(rows):
            rows.append({"id":"test-drinks","name":"Synthetic drinks venue","description":"Test only",
                         "kind":"drinks","area":"my-khe","status":"verified","recommendationType":"researched",
                         "address":"Synthetic address","mealTimes":["late-night"],"openingHours":"Reported test schedule",
                         "verifiedAt":"2026-12-11","sources":[{"url":"https://example.com/drinks","checkedAt":"2026-12-11"}]})
        self.mutate("places", add)
        self.assertEqual(validate(self.root), [])
        self.mutate("dish-places", lambda rows: rows.append({
            "dishId":"ca-phe-muoi","placeId":"test-drinks","verifiedAt":"2026-12-11",
            "sources":[{"url":"https://example.com/menu","checkedAt":"2026-12-11"}]}))
        self.assertEqual(validate(self.root), [])
        self.mutate("dish-places", lambda rows: rows[-1].update(dishId="mi-quang"))
        self.assertTrue(any("drink dishes" in e for e in validate(self.root)))

    def test_verified_provenance_cannot_be_editorial_purpose(self):
        self.mutate("places", lambda rows: rows[0].update(recommendationType="convenient"))
        self.assertTrue(any("provenance" in e for e in validate(self.root)))

    def test_bad_slug(self):
        self.mutate("dishes", lambda d: d[0].update(id="Bò né"))
        self.assertTrue(validate(self.root))

    def test_bad_meal(self):
        self.mutate("dishes", lambda d: d[0].update(mealTimes=["brakfast"]))
        self.assertTrue(validate(self.root))

    def test_unverified_sources(self):
        self.mutate("dishes", lambda d: d[0].update(status="verified", sources=[]))
        self.assertTrue(validate(self.root))

    def test_non_nfc(self):
        self.mutate("dishes", lambda d: d[0].update(name="Bo\u0300 ne\u0301"))
        self.assertTrue(validate(self.root))

    def test_bad_place(self):
        self.mutate("places", lambda d: d.append({
            "id":"test-place","name":"Test","description":"Test","kind":"food","area":"my-khe",
            "cuisine":"vietnamese","status":"draft","recommendationType":"explore",
            "coordinates":{"lat":999,"lng":108},"delivery":[{"platform":"grabfood","url":"javascript:alert(1)","checkedAt":"2026-11-29"}]
        }))
        errors = validate(self.root)
        self.assertTrue(any("coordinates" in e for e in errors))
        self.assertTrue(any("delivery" in e for e in errors))

    def test_missing_link_fields(self):
        self.mutate("dish-places", lambda d: d.append({}))
        self.assertTrue(validate(self.root))

    def test_pin_without_provenance_is_rejected(self):
        self.mutate("places", lambda d: d[0].pop("coordinateSource", None))
        self.assertTrue(any("coordinateSource" in e for e in validate(self.root)))

    def test_pin_with_invalid_source_or_date_is_rejected(self):
        for provenance in (
            {"url":"javascript:alert(1)", "checkedAt":"2026-12-10", "note":"Map pin"},
            {"url":"https://example.com/map", "checkedAt":"2026-02-30", "note":"Map pin"},
            {"url":"https://example.com/map", "checkedAt":"2026-12-10", "note":""},
        ):
            with self.subTest(provenance=provenance):
                self.mutate("places", lambda d: d[0].update(coordinateSource=provenance))
                self.assertTrue(any("coordinateSource" in e for e in validate(self.root)))

    def test_price_estimate_cannot_look_like_a_verified_price(self):
        estimate = {"min":25000, "max":25000, "unit":"per bánh mì",
                    "basis":"owner estimate", "asOf":"2026-11-30"}
        for field, value in (("min",0), ("min",True), ("max",24000),
                             ("max",25000.5), ("unit",""), ("basis","verified"),
                             ("asOf","yesterday")):
            with self.subTest(field=field, value=value):
                bad = dict(estimate, **{field:value})
                self.mutate("places", lambda d: d[0].update(priceEstimateVnd=bad))
                self.assertTrue(any("priceEstimateVnd" in e for e in validate(self.root)))

    def test_draft_research_candidates_stay_distinct(self):
        historical = json.loads((ROOT / "tests" / "fixtures" / "accepted-20261210" / "places.json").read_text(encoding="utf-8"))
        current = json.loads((ROOT / "data" / "places.json").read_text(encoding="utf-8"))
        old, now = ({p["id"]:p for p in rows} for rows in (historical, current))
        for slug in ("bo-ne-lan-huong", "bun-cha-thai-phien"):
            self.assertEqual(old[slug]["status"], "draft")
            self.assertEqual(now[slug]["status"], "verified")
            self.assertTrue(now[slug]["sources"])
            self.assertNotIn("coordinates", now[slug])

    def test_estimates_retain_owner_basis_and_date(self):
        places = json.loads((ROOT / "data" / "places.json").read_text(encoding="utf-8"))
        estimates = [p["priceEstimateVnd"] for p in places if "priceEstimateVnd" in p]
        self.assertEqual(len(estimates), 5)
        self.assertTrue(all(p["basis"] == "owner estimate" and p["asOf"] == "2026-11-30" for p in estimates))


if __name__ == "__main__":
    unittest.main()
