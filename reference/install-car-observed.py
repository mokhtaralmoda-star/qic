#!/usr/bin/env python3
"""Compile sanitized car UI observations only; never use auth/session or source JS."""
import json
from pathlib import Path
from bs4 import BeautifulSoup
import collect_product as collector

ROOT = collector.ROOT
REF = ROOT / 'reference/car-observed'
UI = ROOT / 'client/src/lib/car-ui'
FLOWS = ROOT / 'client/src/lib/original-flows/car'
UI.mkdir(parents=True, exist_ok=True)
FLOWS.mkdir(parents=True, exist_ok=True)
registry_path = ROOT / 'client/src/lib/original-flow-pages.json'
registry = json.loads(registry_path.read_text())
rows = {(r['productId'], r['locale'], r['route']): r for r in registry['captures']}

for locale in ['ar', 'en']:
    cases = ['chassis-auto', 'chassis-manual', 'make-options', 'model-options', 'model-expanded', 'year-options', 'seats-options', 'cylinders-options', 'more-details', 'vehicle-type-options', 'registration-date-options', 'promo']
    for state in cases:
        source = REF / f'{locale}-{state}.html'
        if not source.exists():
            continue
        meta = json.loads(source.with_suffix('.json').read_text())
        route_state = 'more-details' if state in ['more-details', 'vehicle-type-options', 'registration-date-options', 'promo'] else 'chassis-number'
        page_id = 'car-flow-' + route_state
        route = 'car-insurance/flow/' + route_state
        info = collector.collect(page_id, route, locale, main_selector='body', source_path=str(source), source_url=meta['sourceUrl'])
        staged = Path(info['html_path'])
        soup = BeautifulSoup(staged.read_text(), 'html.parser')
        main = soup.find('main')
        main['data-product-id'] = page_id
        main['data-original-flow-product'] = 'car'
        main['lang'] = locale
        main['dir'] = 'rtl' if locale == 'ar' else 'ltr'
        main['class'] = list(dict.fromkeys(main.get('class', []) + (['rtl'] if locale == 'ar' else [])))
        for nested in main.select('main'):
            nested.name = 'section'
        for node in main.select('script,iframe,object,embed,input[type="hidden"]'):
            node.decompose()
        for field in main.select('input,textarea'):
            field.attrs.pop('value', None)
            field['autocomplete'] = 'off'
            field['data-private'] = 'true'
        if route_state == 'more-details':
            summary_title = main.select_one('.details-car__content-title')
            if summary_title:
                summary_title.clear()
            for value in main.select('.details-car__content-desc-row span'):
                value.clear()
        for button in main.select('button'):
            if button.get_text(' ', strip=True) in ['متابعة', 'Continue']:
                button['data-original-flow-gate'] = ''
        for form in main.select('[data-local-demo-form]'):
            form['data-original-flow-form'] = ''
        html = str(main).strip() + '\n'
        (UI / f'{locale}-{state}.html').write_text(html)
        if state in ['chassis-auto', 'more-details']:
            key = f'{locale}-{route_state}.html'
            (FLOWS / key).write_text(html)
            row = {'productId': 'car', 'locale': locale, 'route': route, 'entryRoute': 'car-insurance/flow', 'title': ('بيانات سيارتك' if locale == 'ar' else 'Your car details') if route_state == 'chassis-number' else ('معلومات إضافية' if locale == 'ar' else 'More details'), 'htmlKey': f'car/{key}', 'styleHref': f'/qic-pages/{page_id}-{locale}.css', 'sourceUrl': meta['sourceUrl'], 'blocker': 'واجهة محلية بلا إرسال بيانات أو استعلام عميل.' if locale == 'ar' else 'Local UI only; no form submission or customer lookup.', 'entry': False}
            rows[('car', locale, route)] = row
        # Keep only the source native popup, not another whole page, for control adapters.
        popup = main.select_one('.ds-base-select__dropdown')
        if popup:
            (UI / f'{locale}-{state}.html').write_text(str(popup).strip() + '\n')
        staged.unlink()
        if staged.parent.exists() and not any(staged.parent.iterdir()):
            staged.parent.rmdir()
        print('Prepared', locale, state, 'assets', len(info['assets']), 'warnings', len(info['failures']), flush=True)
registry['captures'] = sorted(rows.values(), key=lambda r: (r['productId'], r['locale'], r['route']))
registry_path.write_text(json.dumps(registry, ensure_ascii=False, indent=2) + '\n')
