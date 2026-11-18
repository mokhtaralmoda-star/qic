#!/usr/bin/env python3
"""Apply safe, local presentation interactions to one existing product snapshot."""
from pathlib import Path
import argparse
import re
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]

def annotate(product: str, locale: str):
    path = ROOT / f'client/src/lib/products/{product}/{locale}.html'
    soup = BeautifulSoup(path.read_text(), 'html5lib')
    main = soup.select_one('main')
    if not main:
        raise RuntimeError('No main to annotate')
    main['data-product-id'] = product
    for node in main.select('.main__hero--pending, .main__wrapper--pending'):
        node['class'] = [x for x in node.get('class',[]) if not x.endswith('--pending')]
    if 'main__hero--pending' in main.get('class',[]):
        main['class'].remove('main__hero--pending')
    for i, item in enumerate(main.select('.faq__item'), 1):
        trigger = item.select_one('.faq__item-title')
        answer = item.select_one('.faq__item-description')
        if not trigger or not answer:
            continue
        panel_id = f'{product}-{locale}-faq-{i}'
        trigger['data-local-action'] = 'accordion'
        trigger['data-local-panel'] = panel_id
        trigger['aria-controls'] = panel_id
        trigger['aria-expanded'] = 'false'
        trigger['role'] = 'button'
        trigger['tabindex'] = '0'
        answer['id'] = panel_id
        answer['data-local-answer'] = ''
        answer['hidden'] = ''
        answer['style'] = re.sub(r'display\s*:\s*none\s*;?', '', answer.get('style','')).strip()
    for more in main.select('[data-test="faq-more-button"]'):
        more['data-local-action'] = 'faq-more'
    demo_pattern = re.compile(r'get (?:a |your )?(?:quote|offer)|buy|request (?:a )?(?:quote|callback)|continue|شراء|عرض (?:السعر|سعر)|احصل على|متابعة|اطلب',re.I)
    for button in main.select('button'):
        if button.has_attr('data-local-action'):
            continue
        if demo_pattern.search(button.get_text(' ',strip=True)):
            anchor = button.find_parent('a')
            (anchor or button)['data-local-action'] = 'demo'
    for bad in main.select('script,iframe,object,embed,form'):
        raise RuntimeError(f'Unsafe tag in materialized markup: {bad.name}')
    for field in main.select('input,select,textarea'):
        field['disabled'] = ''
        field['aria-disabled'] = 'true'
        field.attrs.pop('name',None)
        field.attrs.pop('value',None)
    text = str(main).strip()
    path.write_text('\n'.join(line.rstrip() for line in text.splitlines()).rstrip()+'\n')
    print(product,locale,'text',len(main.get_text(' ',strip=True)),'h1',len(main.select('h1')),'FAQs',len(main.select('[data-local-action="accordion"]')))

if __name__ == '__main__':
    parser=argparse.ArgumentParser();parser.add_argument('products',nargs='+');args=parser.parse_args()
    for product in args.products:
        for locale in ['en','ar']:
            annotate(product,locale)
