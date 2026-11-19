#!/usr/bin/env python3
"""Register only sanitized observed insured-info UI and retain the public personal variant."""
from pathlib import Path
import json
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[4]
registry_path = ROOT / 'client/src/lib/original-flow-pages.json'
registry = json.loads(registry_path.read_text())
for locale in ('ar', 'en'):
    row = next(row for row in registry['captures'] if row['productId'] == 'car' and row['locale'] == locale and row['route'] == 'car-insurance/flow/insured-info')
    html_key = f'car/observed-{locale}-insured-company.html'
    html_path = ROOT / 'client/src/lib/original-flows' / html_key
    style_href = f'/qic-pages/car-observed-insured-company-{locale}.css'
    css_path = ROOT / 'client/public' / style_href.lstrip('/')
    if not html_path.is_file() or not css_path.is_file():
        raise ValueError('Generated observed HTML/CSS must exist before registration')
    soup = BeautifulSoup(html_path.read_text(), 'html.parser')
    main = soup.select_one('main[data-original-flow-product="car"][data-product-id="car-flow-insured-info"][data-source-provenance="observed"]')
    if main is None or soup.select('script,iframe,form,input[value]'):
        raise ValueError('Only sanitized local observed markup is accepted')
    civil = main.select_one('input[name="civilId"]')
    if not civil or not civil.has_attr('disabled') or not main.select_one('input[name="companyName"][maxlength="60"]'):
        raise ValueError('Company branch fields and disabled identifier must match the observed source')
    if not main.select_one('input[name="vin"][maxlength="17"]'):
        raise ValueError('Observed VIN branch must be retained')
    if row.get('variantKey') == 'company':
        personal = next(variant for variant in row['variants'] if variant['key'] == 'personal')
    else:
        personal = {key: row[key] for key in ('htmlKey', 'styleHref', 'provenance', 'blocker', 'sourceUrls', 'missingRuntime') if key in row}
        personal.update({'key': 'personal', 'label': 'فرد — قالب عام غير مرصود' if locale == 'ar' else 'Individual — public template, not observed'})
    metadata = json.loads((ROOT / f'reference/car-observed/{locale}-insured-company.json').read_text())
    source = BeautifulSoup((ROOT / f'reference/car-observed/{locale}-insured-company.html').read_text(), 'html.parser')
    row.update({'htmlKey': html_key, 'styleHref': style_href, 'sourceUrl': metadata['sourceUrl'], 'sourceUrls': [metadata['sourceUrl'], *[e['href'] for e in source.select('link[rel="stylesheet"][href]')]], 'provenance': 'observed', 'blocker': 'فرع شركة مرصود منقح؛ كل القيم فارغة ولا إرسال أو تحقق عميل. فرع الفرد البديل قالب عام وليس مرصوداً.' if locale == 'ar' else 'Sanitized observed company branch; blank values and no submission/customer lookup. The individual alternative is a public template, not observed.', 'variantKey': 'company', 'variantLabel': 'شركة — مرصود' if locale == 'ar' else 'Company — observed', 'variants': [personal], 'previousRoute': 'car-insurance/flow/plate-number', 'nextRoute': 'car-insurance/flow/policy-date', 'missingRuntime': ['No user/company identifier, name, email or VIN from the source is copied, transmitted or saved.', 'Individual customer lookup, identity expiry/gender/full-name branches remain unobserved; the existing public template is an explicit local display alternative only.', 'Local ordinary validation/navigation are not QIC insuredInfo submission, active-policy lookup, live quote retrieval, payment or issuance.']})
registry_path.write_text(json.dumps(registry, ensure_ascii=False, indent=2) + '\n')
print('Registered observed company branches; retained explicit public personal variants, no new source route.')
