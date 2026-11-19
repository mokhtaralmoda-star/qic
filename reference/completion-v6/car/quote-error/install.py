#!/usr/bin/env python3
"""Observed error UI only; English copy is public i18n-derived, not a live English capture."""
from pathlib import Path
from bs4 import BeautifulSoup, Comment
import json

ROOT = Path(__file__).resolve().parents[4]
source = ROOT / 'reference/car-observed/ar-quote-load-error.html'
translations = json.loads((ROOT / 'reference/recovery-v2/common/motor-messages-en.json').read_text())['text']
copy_keys = {'.something-wrong__title': 'qic.error.title', '.something-wrong__desc': 'qic.error.desc', '.something-wrong__reload-btn .ds-base-button__content-inner': 'qic.error.tryagain', '.whatsapp-btn .ds-base-button__content-inner': 'qic.help.whatsapp', '.hotline-btn .ds-base-button__content-inner': 'qic.help.hotline'}
registry_path = ROOT / 'client/src/lib/original-flow-pages.json'
registry = json.loads(registry_path.read_text())
artifacts = []
for locale in ('ar','en'):
    soup = BeautifulSoup(source.read_text(), 'html.parser')
    main = soup.new_tag('main', attrs={'lang': locale, 'dir': 'rtl' if locale == 'ar' else 'ltr', 'class': 'rtl' if locale == 'ar' else '', 'data-original-flow-product': 'car', 'data-product-id': 'car-flow-quote', 'data-source-provenance': 'observed' if locale == 'ar' else 'public-template', 'data-local-quote-error': 'true'})
    for child in list(soup.body.contents):
        if isinstance(child, Comment):continue
        main.append(child.extract())
    if locale == 'en':
        for selector, key in copy_keys.items():
            node = main.select_one(selector)
            if not node:raise ValueError(f'Missing source label: {selector}')
            node.clear();node.append(translations[key])
        for node in main.select('.flow-widget__header-return--rtl'):node['class'].remove('flow-widget__header-return--rtl')
        for node in main.select('.rtl'):node['class'].remove('rtl')
        source_ar = json.loads((ROOT / 'reference/recovery-v2/common/motor-messages-ar.json').read_text())['text']
        for text in list(main.find_all(string=True)):
            key = next((key for key,value in source_ar.items() if value == text.strip() and key in translations), None)
            if key:text.replace_with(translations[key])
        main['data-source-template-recovered']='true'
    for node in list(main.select('form,script,iframe,input,textarea')):node.decompose()
    for button in main.select('button'):
        button['type'] = 'button'
    for anchor in main.select('a[href]'):
        href=anchor.get('href','')
        if 'qic.online/ar/car-insurance' in href:anchor['href']=f'/{locale}/car-insurance'
    for anchor in main.select('.whatsapp-link,.hotline-link'):
        anchor['href']='#'
        anchor['data-local-provider-contact']='blocked'
    logo = main.select_one('a[data-test="logo-link"]')
    if logo:logo['href'] = f'/{locale}/car-insurance'
    back = main.select_one('.flow-widget__header-return')
    if back:back['data-original-flow-back'] = f'/{locale}/car-insurance/flow/policy-date'
    html_key = f'car/observed-{locale}-quote-load-error.html' if locale == 'ar' else f'car/recovered-{locale}-quote-load-error.html'
    html_path = ROOT / 'client/src/lib/original-flows' / html_key
    html_path.write_text(str(main).rstrip()+'\n')
    css = (ROOT / f'client/public/qic-pages/car-observed-policy-date-{locale}.css').read_text()
    if 'something-wrong' not in css:raise ValueError('Source error styles absent from shared local CSS')
    style = f'/qic-pages/car-quote-load-error-{locale}.css'
    (ROOT / 'client/public' / style.lstrip('/')).write_text(css.rstrip()+'\n')
    row = next(r for r in registry['captures'] if r['productId']=='car' and r['locale']==locale and r['route']=='car-insurance/flow/quote')
    row['variantKey'] = 'summary'
    row['variantLabel'] = 'الملخص — قالب عام' if locale == 'ar' else 'Summary — public template'
    variants = [v for v in row.get('variants',[]) if v['key']!='load-error']
    variants.append({'key': 'load-error', 'label': 'خطأ تحميل — مرصود' if locale == 'ar' else 'Load error — source i18n-derived', 'htmlKey': html_key, 'styleHref': style, 'provenance': 'observed' if locale=='ar' else 'public-template', 'blocker': 'حالة خطأ المصدر المرصودة؛ لا إعادة تسعير أو سجلات خطأ أو تواصل من النسخة.' if locale=='ar' else 'Observed Arabic error structure with public English source copy; no quote retry, error logs or contact from this preview.', 'sourceUrls': ['https://qic.online/ar/car-insurance/flow/quote'], 'missingRuntime': ['Actual source returned error before summary loading; details and quote retries were not opened or submitted.', 'English labels derive from public i18n, not a live English quote reload.', 'No pricing/payment/private application data is available in this branch.']})
    row['variants'] = variants
    artifacts.extend([str(html_path.relative_to(ROOT)), 'client/public'+style])
registry_path.write_text(json.dumps(registry, ensure_ascii=False, indent=2)+'\n')
(Path(__file__).parent/'manifest.json').write_text(json.dumps({'source': str(source.relative_to(ROOT)), 'status': 'observed-ar-error-with-i18n-derived-en', 'files': artifacts, 'sourceRetry': False, 'privateValues': False}, ensure_ascii=False, indent=2)+'\n')
print('Registered local quote load-error variants without replacing the summary or creating a source request.')
