#!/usr/bin/env python3
"""Localize explicit external source CSS assets, preserving already-local URLs."""
from pathlib import Path
import sys
import json
import hashlib

ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / 'reference'))
import collect_product as collector

OUT = Path(__file__).resolve().parent
manifest_path = OUT / 'manifest.json'
manifest = json.loads(manifest_path.read_text())
for locale in ('ar', 'en'):
    path = ROOT / f'client/public/qic-pages/car-observed-insured-company-{locale}.css'
    mappings, failures, protected = {}, [], []

    def preserve_local(match):
        raw = match.group(2).strip().strip('"\'')
        if raw.startswith('/') and not raw.startswith('//'):
            if not (ROOT / 'client/public' / raw.lstrip('/')).is_file():
                raise ValueError(f'Already-local CSS asset is missing: {raw}')
            token = f'url(data:__qic_local_asset_{len(protected)})'
            protected.append((token, match.group(0)))
            return token
        return match.group(0)

    css = collector.URL_RE.sub(preserve_local, path.read_text())
    css = collector.rewrite_css(css, 'https://static.qic.online/apps/motor-qatar-car/b8c06208/assets/index-CZMg_Ye4.css', mappings, failures)
    if failures:
        raise ValueError(f'Unresolved external source CSS assets: {failures}')
    restore = {token[4:-1]: original for token, original in protected}
    css = collector.URL_RE.sub(lambda match: restore.get(match.group(2), match.group(0)), css)
    if '__qic_local_asset_' in css:
        raise ValueError('Unrestored local CSS asset token')
    path.write_text(css.rstrip() + '\n')
    manifest['cssAssets'][locale] = [entry for entry in manifest['cssAssets'][locale] if 'unresolvedCssAssetUrls' not in entry]
    manifest['outputs'][locale]['cssSha256'] = hashlib.sha256(path.read_bytes()).hexdigest()
    previous = manifest.setdefault('localizedCssAssets', {}).get(locale, {})
    manifest['localizedCssAssets'][locale] = {**previous, **mappings}
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
print('Localized both source CSS bundles; already-local assets retained, external assets mapped locally.')
