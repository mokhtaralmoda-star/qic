#!/usr/bin/env python3
"""Read two explicitly referenced public locale resources; no account/service requests."""
import hashlib
import json
from pathlib import Path

import requests

OUT = Path(__file__).resolve().parent
RESOURCES = {
    'en': 'https://portal.static.qic.online/13eb2dba/_i18n/e9e5d774/en/messages.json',
    'ar': 'https://portal.static.qic.online/13eb2dba/_i18n/e9e5d774/ar/messages.json',
}


def flatten(value, prefix='', result=None):
    result = {} if result is None else result
    if isinstance(value, dict):
        for key, child in value.items():
            flatten(child, f'{prefix}.{key}' if prefix else key, result)
    elif isinstance(value, list):
        for index, child in enumerate(value):
            flatten(child, f'{prefix}.{index}', result)
    elif isinstance(value, str):
        result[prefix] = value
    return result


for locale, url in RESOURCES.items():
    # Independent anonymous calls: do not attach cookies, credentials or a browser session.
    response = requests.get(url, timeout=60)
    response.raise_for_status()
    if 'application/json' not in response.headers.get('content-type', ''):
        raise RuntimeError('Expected a public JSON locale resource')
    messages = flatten(response.json()[locale])
    output = {
        'sourceUrl': url,
        'sourceSha256': hashlib.sha256(response.content).hexdigest(),
        'locale': locale,
        'method': 'Anonymous GET of the public static Nuxt locale resource declared by its loader; translation strings only.',
        'text': messages,
    }
    (OUT / f'portal-messages-{locale}.json').write_text(json.dumps(output, ensure_ascii=False, indent=2) + '\n')
    print(f'{locale}: {len(messages)} public translation strings saved', flush=True)
