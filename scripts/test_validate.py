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

    def test_bad_slug(self):
        self.mutate("dishes", lambda d: d[0].update(id="Bò né"))
        self.assertTrue(validate(self.root))

    def test_bad_meal(self):
        self.mutate("dishes", lambda d: d[0].update(mealTimes=["brakfast"]))
        self.assertTrue(validate(self.root))

    def test_unverified_sources(self):
        self.mutate("dishes", lambda d: d[0].update(status="verified"))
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


if __name__ == "__main__":
    unittest.main()
