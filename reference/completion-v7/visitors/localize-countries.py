#!/usr/bin/env python3
"""Copy only flags explicitly present in QIC's public country menu."""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / 'reference'))
import collect_product as collector
rows = json.loads((OUT / 'countries-raw.json').read_text())
assets, failures = {}, []
def copy(row):
    row = dict(row)
    row['flag'] = collector.local_asset(row['flag'], 'https://qic.online/en/visitors', assets, failures)
    return row
with ThreadPoolExecutor(max_workers=4) as pool:
    localized = list(pool.map(copy, rows))
if failures:
    raise RuntimeError(failures)
(ROOT / 'client/src/lib/visitor-phone-countries.json').write_text(json.dumps(localized, ensure_ascii=False, indent=2) + '\n')
(OUT / 'country-assets.json').write_text(json.dumps(assets, indent=2) + '\n')
print('Localized only public source flags:', len(localized), flush=True)
