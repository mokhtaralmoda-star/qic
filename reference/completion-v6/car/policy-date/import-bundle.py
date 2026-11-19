#!/usr/bin/env python3
"""Import only already-sanitized calendar captures, never a browser/app/session value."""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]

def find(value):
    if isinstance(value, dict):
        if any(key in value and isinstance(value[key], dict) and 'html' in value[key] for key in ('main', 'months', 'years')):
            return value
        for item in value.values():
            result = find(item)
            if result:
                return result
    elif isinstance(value, list):
        for item in value:
            result = find(item)
            if result:
                return result
    elif isinstance(value, str):
        try:
            return find(json.loads(value))
        except ValueError:
            return None
    return None

bundle = find(json.loads(Path(sys.argv[1]).read_text()))
if not bundle:
    raise ValueError('No captured calendar bundle')
for key, capture in bundle.items():
    if key not in ('main', 'months', 'years'):
        continue
    if not capture.get('sanitized') or not capture.get('selectedPolicyDateRemoved'):
        raise ValueError('Required in-browser privacy flags absent')
    locale = 'ar' if '/ar/' in capture['sourceUrl'] else 'en'
    payload = Path(__file__).resolve().parent / f'{locale}-{key}-sanitized.json'
    payload.write_text(json.dumps(capture, ensure_ascii=False) + '\n')
    state = 'policy-date' if key == 'main' else 'policy-date-' + key
    subprocess.run([sys.executable, str(ROOT / 'reference/capture-car-layout.py'), state, str(payload)], check=True)
