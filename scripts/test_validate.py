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
        places = json.loads((ROOT / "data" / "places.json").read_text(encoding="utf-8"))
        by_id = {p["id"]:p for p in places}
        for slug in ("bo-ne-lan-huong", "bun-cha-thai-phien"):
            self.assertEqual(by_id[slug]["status"], "draft")
            self.assertNotIn("coordinates", by_id[slug])

    def test_estimates_retain_owner_basis_and_date(self):
        places = json.loads((ROOT / "data" / "places.json").read_text(encoding="utf-8"))
        estimates = [p["priceEstimateVnd"] for p in places if "priceEstimateVnd" in p]
        self.assertEqual(len(estimates), 5)
        self.assertTrue(all(p["basis"] == "owner estimate" and p["asOf"] == "2026-11-30" for p in estimates))


if __name__ == "__main__":
    unittest.main()
