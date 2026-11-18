#!/usr/bin/env python3
"""Import a sanitized browser layout result; never read cookies, storage or auth data."""
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'reference/car-observed'
OUT.mkdir(parents=True, exist_ok=True)


def find_capture(value):
    if isinstance(value, dict):
        if isinstance(value.get('html'), str) and value.get('sourceUrl'):
            return value
        for child in value.values():
            found = find_capture(child)
            if found:
                return found
    elif isinstance(value, list):
        for child in value:
            found = find_capture(child)
            if found:
                return found
    elif isinstance(value, str):
        try:
            return find_capture(json.loads(value))
        except (ValueError, TypeError):
            return None
    return None


if __name__ == '__main__':
    state, filename = sys.argv[1:3]
    if not state.replace('-', '').replace('_', '').isalnum():
        raise SystemExit('Invalid capture state')
    capture = find_capture(json.loads(Path(filename).read_text()))
    if not capture:
        raise SystemExit('No sanitized layout result found')
    soup = BeautifulSoup(capture['html'], 'html.parser')
    for node in soup.select('script,noscript,iframe,object,embed,input[type="hidden"],.grecaptcha-badge'):
        node.decompose()
    if soup.head:
        for node in list(soup.head.find_all(recursive=False)):
            if node.name == 'link' and 'stylesheet' in node.get('rel', []):
                continue
            if node.name in ('title', 'style'):
                continue
            if node.name == 'meta' and (node.has_attr('charset') or node.get('name') == 'viewport'):
                continue
            node.decompose()
    for node in soup.find_all():
        for attr in list(node.attrs):
            if attr.lower().startswith('on'):
                del node[attr]
        if node.name in ('input', 'textarea'):
            node.attrs.pop('value', None)
        if node.name == 'form':
            node.attrs.pop('action', None)
            node.attrs.pop('method', None)
    locale = 'ar' if '/ar/' in capture['sourceUrl'] else 'en'
    path = OUT / f'{locale}-{state}.html'
    path.write_text(str(soup).rstrip() + '\n')
    meta = {key: value for key, value in capture.items() if key != 'html'}
    meta.update({'state': state, 'locale': locale, 'capturedAt': datetime.now(timezone.utc).isoformat(),
                 'sanitized': True, 'personalValuesRemoved': True})
    path.with_suffix('.json').write_text(json.dumps(meta, ensure_ascii=False, indent=2) + '\n')
    print('Saved sanitized layout:', path)
