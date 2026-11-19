#!/usr/bin/env python3
"""Install sanitized observed PlateNumberPage UI only; no source JS or service calls."""
from pathlib import Path
import json
import sys
from copy import deepcopy
from bs4 import BeautifulSoup, Comment

ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / 'reference'))
import collect_product as collector

OUT = Path(__file__).resolve().parent
registry_path = ROOT / 'client/src/lib/original-flow-pages.json'
registry = json.loads(registry_path.read_text())
rows = {(r['productId'], r['locale'], r['route']): r for r in registry['captures']}
metadata = []
for locale in ('ar', 'en'):
    source_path = ROOT / f'reference/car-observed/{locale}-plate-number.html'
    meta = json.loads(source_path.with_suffix('.json').read_text())
    source = BeautifulSoup(source_path.read_text(), 'html.parser')
    if not meta.get('sanitized') or source.select('script,iframe,input[value],input[type="hidden"]'):
        raise ValueError('Only a sanitized source capture is permitted')
    if not source.select_one('input[name="plateNumber"][data-test="plate-number"]'):
        raise ValueError('The observed PlateNumberPage field is missing')
    route = 'car-insurance/flow/plate-number'
    page_id = 'car-flow-plate-number'
    info = collector.collect(page_id, route, locale, main_selector='body', source_path=str(source_path), source_url=meta['sourceUrl'])
    if info['failures']:
        raise ValueError(f"Unresolved source CSS/assets: {info['failures']}")
    document = BeautifulSoup('<main></main>', 'html.parser')
    main = document.main
    main.attrs = {'class': 'rtl' if locale == 'ar' else '', 'data-product-id': page_id, 'data-original-flow-product': 'car', 'data-source-provenance': 'observed', 'data-original-flow-step': 'plate-number', 'lang': locale, 'dir': 'rtl' if locale == 'ar' else 'ltr'}
    for child in list(source.body.contents):
        main.append(deepcopy(child))
    for comment in list(main.find_all(string=lambda value: isinstance(value, Comment))):
        comment.extract()
    for tag in main.select('script,iframe,object,embed,input[type="hidden"]'):
        tag.decompose()
    for form in main.select('form'):
        form.name = 'div'
        for attr in ('action', 'method', 'enctype', 'onsubmit'):
            form.attrs.pop(attr, None)
        form['data-local-demo-form'] = ''
        form['data-original-flow-form'] = ''
    for node in main.find_all():
        for attr in list(node.attrs):
            if attr.lower().startswith('on'):
                del node[attr]
        for attr in ('src', 'poster'):
            value = node.get(attr)
            if value in info['assets']:
                node[attr] = info['assets'][value]
    input_node = main.select_one('input[name="plateNumber"]')
    input_node['data-private'] = 'true'
    input_node['data-hj-suppress'] = ''
    input_node['maxlength'] = '8'
    input_node['pattern'] = '[A-Za-z0-9]{1,8}'
    input_node['autocomplete'] = 'off'
    input_node.attrs.pop('value', None)
    input_node['data-local-field'] = 'plateNumber'
    input_node.find_parent(class_='ds-base-input')['data-source-component'] = 'PlateNumberInput'
    for button in main.select('button'):
        button['type'] = 'button'
        button['data-local-action'] = 'plate-number-lookup'
        # Source enabled validation button remains visually enabled; the local adapter
        # handles validation and blocks lookup, never a source submit.
        button.attrs.pop('formaction', None)
        button.attrs.pop('formmethod', None)
    back = main.select_one('.flow-widget__header-return')
    back['data-original-flow-back'] = f'/{locale}/car-insurance/flow/select-insurance-plan'
    for anchor in main.select('a[href]'):
        if anchor.get('href', '').startswith('https://qic.online/'):
            anchor['href'] = f'/{locale}/car-insurance'
            anchor.attrs.pop('target', None)
            anchor.attrs.pop('rel', None)
    # Source progress 72/63 is retained as an observed-branch snapshot, not inferred
    # from a fabricated general policy. Runtime progression is not implemented.
    progress = main.select_one('.progress')
    if progress:
        progress['data-source-observed-branch'] = 'plate-number-single-plate-type'
    html_path = ROOT / f'client/src/lib/original-flows/car/observed-{locale}-plate-number.html'
    html_path.write_text(str(main).strip() + '\n')
    staged = Path(info['html_path'])
    staged.unlink()
    old = rows.get(('car', locale, route))
    if old and old.get('provenance') == 'observed' and old.get('htmlKey') != f'car/{html_path.name}':
        raise ValueError('Do not replace an unrelated observed capture')
    row = {'productId': 'car', 'locale': locale, 'route': route, 'entryRoute': 'car-insurance/flow', 'title': 'أدخل رقم اللوحة' if locale == 'ar' else 'Enter plate number', 'htmlKey': f'car/{html_path.name}', 'styleHref': f'/qic-pages/{page_id}-{locale}.css', 'sourceUrl': meta['sourceUrl'], 'blocker': 'شاشة مرصودة منقحة بلا إرسال رقم لوحة أو بحث عميل؛ خيارات نوع اللوحة الأخرى ونتائج الخدمة غير منقولة.' if locale == 'ar' else 'Sanitized observed screen; no plate submission or customer lookup. Other plate-type branches and service results are not copied.', 'entry': False, 'provenance': 'observed', 'previousRoute': 'car-insurance/flow/select-insurance-plan', 'nextRoute': 'car-insurance/flow/insured-info', 'missingRuntime': ['Observed branch exposes no plate-type select. Other branches depend on getPlateTypes(vehicleTypeId,vehicleUsageId) and current-year registration.', 'Validation operates locally only; plate lookup, identifier submission, quotes, customer, payment and issuance remain unconnected.']}
    rows[('car', locale, route)] = row
    metadata.append({'capture': row, 'assets': info['assets'], 'sourceCssFiles': [e['href'] for e in source.select('link[rel="stylesheet"]')]})
registry['captures'] = sorted(rows.values(), key=lambda row: (row['productId'], row['locale'], row['route']))
registry_path.write_text(json.dumps(registry, ensure_ascii=False, indent=2) + '\n')
(OUT / 'observed-manifest.json').write_text(json.dumps({'productId': 'car', 'provenance': 'observed', 'screens': metadata}, ensure_ascii=False, indent=2) + '\n')
print('Installed observed AR/EN plate screens; original DOM/CSS, local validation only.')
