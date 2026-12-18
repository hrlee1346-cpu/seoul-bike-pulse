"""Rebuild the offline candidate index from the existing aggregate report."""
import json, re, base64, gzip
from pathlib import Path

here = Path(__file__).resolve().parent
source = here.parent / "pulse-theme/seoul-bike-2025-rebalancing-flows.html"
original = json.loads(re.search(r'<script id="data" type="application/json">(.*?)</script>', source.read_text(), re.S)[1])
routes = original["routes"]
for col, expected in [(2,1708708),(3,252116)]:
    assert sum(r[col] for r in routes[0]) == sum(r[col] for month in routes[1:] for r in month) == expected
    for month, counts in enumerate(original["months"],1):
        assert sum(r[col] for r in routes[month]) == counts[col-1]
assert len(routes[0]) == 144433
assert len({tuple(r[:2]) for r in routes[0]}) == len(routes[0])
payload = json.dumps({key:original[key] for key in ("stations","routes","flow")}, ensure_ascii=False, separators=(",",":"))
packed = base64.b64encode(gzip.compress(payload.encode(), compresslevel=6, mtime=0)).decode()
(here / "movement-data.js").write_text('window.pulseMovementData="'+packed+'";\n')
