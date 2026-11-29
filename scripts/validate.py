import json
from pathlib import Path
root = Path(__file__).resolve().parents[1] / "data"
def read(name):
    rows = json.loads((root / (name + ".json")).read_text(encoding="utf-8"))
    assert isinstance(rows, list), name
    return rows
ids = {}
for name in ("dishes", "places", "experiences"):
    rows = read(name)
    seen = set()
    for row in rows:
        for key in ("id", "name", "category", "status"):
            assert isinstance(row.get(key), str) and row[key].strip(), (name, key)
        assert row["id"] not in seen, row["id"]
        assert row["status"] in ("draft", "verified", "retired"), row
        seen.add(row["id"])
    ids[name] = seen
pairs = set()
for row in read("dish-places"):
    pair = (row["dishId"], row["placeId"])
    assert pair[0] in ids["dishes"] and pair[1] in ids["places"], pair
    assert pair not in pairs, pair
    pairs.add(pair)
print("Basic data integrity checks passed")
