#!/usr/bin/env python3
"""Register observed policy-date UI only; no source request or selected date."""
from pathlib import Path
import json
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[4]
p = ROOT / 'client/src/lib/original-flow-pages.json'
registry = json.loads(p.read_text())
for locale in ('ar', 'en'):
    row = next(r for r in registry['captures'] if r['productId'] == 'car' and r['locale'] == locale and r['route'] == 'car-insurance/flow/policy-date')
    key = f'car/observed-{locale}-policy-date.html'
    html = ROOT / 'client/src/lib/original-flows' / key
    css = f'/qic-pages/car-observed-policy-date-{locale}.css'
    if not html.is_file() or not (ROOT / 'client/public' / css.lstrip('/')).is_file():
        raise ValueError('Observed HTML/CSS must exist')
    soup = BeautifulSoup(html.read_text(), 'html.parser')
    if not soup.select_one('main[data-product-id="car-flow-policy-date"][data-source-provenance="observed"]') or soup.select('form,script,iframe,input[value]'):
        raise ValueError('Observed local sanitized DOM required')
    input_field = soup.select_one('input[name="policyStartDate"][disabled]')
    if not input_field or not soup.select_one('[data-test="calendar-datepicker"]'):
        raise ValueError('Calendar and disabled local-state input required')
    source_path = ROOT / f'reference/car-observed/{locale}-policy-date.html'
    source = BeautifulSoup(source_path.read_text(), 'html.parser')
    row.update({'htmlKey': key, 'styleHref': css, 'provenance': 'observed', 'sourceUrl': f'https://qic.online/{locale}/car-insurance/flow/policy-date', 'sourceUrls': [f'https://qic.online/{locale}/car-insurance/flow/policy-date', *[link['href'] for link in source.select('link[rel="stylesheet"][href]')]], 'previousRoute': 'car-insurance/flow/insured-info', 'nextRoute': 'car-insurance/flow/quote', 'blocker': 'تقويم مرصود منقح مع قوائم الأشهر والسنوات وقواعد محلية فقط؛ لا تاريخ المستخدم أو saveDate أو عرض/شراء.' if locale == 'ar' else 'Sanitized observed calendar with month/year lists and local rules only; no source-selected date, saveDate, quote or purchase.', 'missingRuntime': ['Captured selected/end dates were removed; only local today..today+30 new-policy branch is interactive.', 'Policy-date submission, existing-policy bounds, pricing, final offers and purchase are not reproduced.']})
p.write_text(json.dumps(registry, ensure_ascii=False, indent=2) + '\n')
print('Registered observed AR/EN policy-date without new routes or source calls.')
