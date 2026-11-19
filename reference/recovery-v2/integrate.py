#!/usr/bin/env python3
"""Validate and register recovered public UI templates; no network or service calls."""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[2]
REGISTRY = ROOT / 'client/src/lib/original-flow-pages.json'
FLOW_ROOT = ROOT / 'client/src/lib/original-flows'
PUBLIC = ROOT / 'client/public'
RECOVERY = ROOT / 'reference/recovery-v2'
PRODUCTS = ['car', 'visitors', 'travel', 'hotels', 'life-health', 'home', 'accidents', 'boat', 'golf', 'business', 'school', 'retirement', 'education', 'bills', 'gadget']


def relative_file(raw: str, required_root: Path) -> Path:
    candidate = ROOT / raw
    resolved = candidate.resolve()
    if not resolved.is_relative_to(required_root.resolve()) or not resolved.is_file():
        raise ValueError(f'Expected an existing file under {required_root.relative_to(ROOT)}: {raw}')
    return resolved


def route_value(raw: str) -> str:
    if not isinstance(raw, str) or not raw or raw.startswith('/'):
        raise ValueError(f'Expected a route without locale or leading slash: {raw!r}')
    if re.search(r'[\s\x00-\x1f\x7f]', raw) or ':' in raw or raw.startswith(('ar/', 'en/')):
        raise ValueError(f'Invalid source route: {raw!r}')
    parsed = urlsplit(raw)
    if parsed.query or parsed.fragment or '..' in unquote(parsed.path).split('/'):
        raise ValueError(f'Route must be a literal path, not a user query: {raw!r}')
    return raw.rstrip('/')


def optional_route(raw: object) -> str | None:
    if raw is None or raw == '':
        return None
    return route_value(str(raw))


def check_html(path: Path, product_id: str, locale: str) -> None:
    html = path.read_text(encoding='utf-8')
    if not html.strip() or path.stat().st_size > 1024 * 1024:
        raise ValueError('Template is empty or exceeds the size limit')
    soup = BeautifulSoup(html, 'html.parser')
    if soup.select('script, iframe, object, embed, input[type="hidden"], meta[http-equiv]'):
        raise ValueError('Executable/embedded/hidden source content is not permitted')
    main = soup.select_one(f'main[data-original-flow-product="{product_id}"]')
    if main is None or main.get('data-source-template-recovered') != 'true':
        raise ValueError('Recovered template needs its explicit product/provenance main marker')
    if main.get('lang') != locale or main.get('dir') != ('rtl' if locale == 'ar' else 'ltr'):
        raise ValueError('Template locale/direction mismatch')
    for element in soup.find_all():
        if any(attr.lower().startswith('on') for attr in element.attrs):
            raise ValueError('Executable HTML event attributes are not permitted')
        for attr in ['href', 'src', 'action', 'formaction']:
            value = str(element.get(attr, ''))
            if value.lstrip().lower().startswith(('javascript:', 'vbscript:')):
                raise ValueError('Executable URL found')
        if element.name in ['form', 'button', 'input'] and (element.get('action') or element.get('formaction')):
            raise ValueError('Source form submission action found')
        if element.name in ['input', 'textarea']:
            if element.name == 'textarea' and element.get_text(strip=True):
                raise ValueError('Source textarea values must be empty')
            if element.name == 'input' and element.get('type', 'text') not in ['radio', 'checkbox', 'button', 'submit'] and element.get('value'):
                descriptor = ' '.join(str(element.get(key, '')) for key in ['name', 'id', 'data-test', 'autocomplete']).lower()
                if re.search(r'phone|mobile|email|full.?name|company.?name|qid|passport|civil|vin|birth|dob|expiry|otp|password', descriptor):
                    raise ValueError('A private field has a source value')
        if element.name in ['img', 'source']:
            for attr in ['src', 'srcset']:
                value = str(element.get(attr, ''))
                if not value or value.startswith('data:'):
                    continue
                for item in value.split(','):
                    asset = item.strip().split(' ', 1)[0]
                    if not asset.startswith('/') or asset.startswith('//'):
                        raise ValueError('Browser-loaded assets must be local')
                    asset_path = PUBLIC / unquote(urlsplit(asset).path).lstrip('/')
                    if not asset_path.is_file():
                        raise ValueError(f'Missing local asset: {asset}')


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--apply', action='store_true', help='Write the registry only after all candidate templates validate')
    parser.add_argument('--manifest', action='append', help='Validate only explicitly accepted manifest paths')
    args = parser.parse_args()
    registry = json.loads(REGISTRY.read_text())
    rows = {(row['productId'], row['locale'], row['route']): row for row in registry['captures']}
    existing_routes = {(row['locale'], row['route']): row['productId'] for row in rows.values()}
    metadata = []
    failures = []
    candidates = [(product, RECOVERY / product / 'manifest.json') for product in PRODUCTS]
    if args.manifest:
        candidates = []
        for raw in args.manifest:
            manifest_path = relative_file(raw, ROOT / 'reference')
            product_id = json.loads(manifest_path.read_text()).get('productId')
            if product_id not in PRODUCTS:
                raise ValueError('Unknown manifest product')
            candidates.append((product_id, manifest_path))
    for product_id, manifest_path in candidates:
        if not manifest_path.is_file():
            continue
        manifest = json.loads(manifest_path.read_text())
        if manifest.get('productId') != product_id:
            failures.append({'product': product_id, 'error': 'Manifest product mismatch'})
            continue
        for screen in manifest.get('screens', []):
            try:
                locale = screen['locale']
                if locale not in ['ar', 'en']:
                    raise ValueError('Unsupported locale')
                route = route_value(screen['route'])
                html_path = relative_file(screen['htmlPath'], FLOW_ROOT / product_id)
                css_path = relative_file(screen['cssPath'], PUBLIC / 'qic-pages')
                if not css_path.read_text().strip():
                    raise ValueError('Missing source stylesheet')
                check_html(html_path, product_id, locale)
                sources = screen.get('sourceUrls', [])
                if not sources or any(not isinstance(url, str) or not url.startswith('https://') for url in sources):
                    raise ValueError('Public source URLs are required')
                if screen.get('provenance') != 'public-template':
                    raise ValueError('Recovered templates must not claim live observation')
                key = (product_id, locale, route)
                existing_row = rows.get(key)
                if existing_row and (
                    existing_row.get('provenance') != 'public-template'
                    or existing_row.get('htmlKey') != str(html_path.relative_to(FLOW_ROOT))
                ):
                    raise ValueError('Existing observed/captured screen must not be replaced')
                if (locale, route) in existing_routes and not existing_row:
                    raise ValueError('Source route already belongs to another product')
                title = screen['title'].strip()
                if not title:
                    raise ValueError('Source title is required')
                existing = next((row for row in rows.values() if row['productId'] == product_id), None)
                row = {
                    'productId': product_id,
                    'locale': locale,
                    'route': route,
                    'entryRoute': existing['entryRoute'] if existing else route,
                    'title': title,
                    'htmlKey': str(html_path.relative_to(FLOW_ROOT)),
                    'styleHref': '/' + str(css_path.relative_to(PUBLIC)),
                    'sourceUrl': sources[0],
                    'sourceUrls': sources,
                    'blocker': 'قالب واجهة عام مستعاد؛ لا خدمة تأمين أو تسعير أو إرسال بيانات.' if locale == 'ar' else 'Recovered public UI template; no insurance, pricing or data submission service.',
                    'entry': False,
                    'provenance': 'public-template',
                    'missingRuntime': screen.get('missingRuntime', []),
                }
                for field in ['previousRoute', 'nextRoute']:
                    value = optional_route(screen.get(field))
                    if value is not None:
                        row[field] = value
                metadata.append(row)
                existing_routes[(locale, route)] = product_id
            except (KeyError, ValueError, OSError) as error:
                failures.append({'product': product_id, 'screen': screen.get('route'), 'error': str(error)})
    report = {'validatedScreens': metadata, 'failures': failures, 'applied': False}
    if args.apply and failures:
        raise SystemExit(json.dumps(report, ensure_ascii=False, indent=2))
    if args.apply and metadata:
        for row in metadata:
            rows[(row['productId'], row['locale'], row['route'])] = row
        registry['captures'] = sorted(rows.values(), key=lambda row: (row['productId'], row['locale'], row['route']))
        REGISTRY.write_text(json.dumps(registry, ensure_ascii=False, indent=2) + '\n')
        report['applied'] = True
    (RECOVERY / 'integration.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'validatedScreens': len(metadata), 'failures': failures, 'applied': report['applied']}, ensure_ascii=False))


if __name__ == '__main__':
    main()
