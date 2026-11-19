#!/usr/bin/env python3
"""Restore the observed visitor hero, not an SSR experiment or a redesign."""
import json
import sys
from pathlib import Path
from bs4 import BeautifulSoup, Comment

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / 'reference'))
import collect_product as collector


def install(locale):
    evidence = json.loads((OUT / f'{locale}-hydrated-hero.json').read_text())
    assert evidence['sanitized'] and evidence['inputValuesRemoved']
    assert evidence['sourceUrl'] == f'https://qic.online/{locale}/visitors'
    source = BeautifulSoup(evidence['heroHtml'], 'html.parser')
    hero = source.select_one('section.offer-visitors-prefill')
    assert hero and not hero.select('input[value], script, iframe, form')
    assets, failures = {}, []
    for comment in hero.find_all(string=lambda n: isinstance(n, Comment)):
        comment.extract()
    for node in hero.select('*'):
        for attr in list(node.attrs):
            if attr.startswith(('on', 'data-manus')) or attr in ['action', 'method', 'formaction', 'value']:
                node.attrs.pop(attr, None)
        for attr in ['src', 'srcset']:
            if node.has_attr(attr):
                node[attr] = collector.local_asset(node[attr], evidence['sourceUrl'], assets, failures)
    phone = hero.select_one('input')
    phone.attrs.pop('name', None)
    phone.attrs.pop('value', None)
    phone['data-local-field'] = 'phone'
    phone['data-private'] = 'true'
    phone['data-hj-suppress'] = ''
    phone['disabled'] = ''
    phone['aria-disabled'] = 'true'
    phone['aria-label'] = 'رقم الهاتف — معاينة محلية فقط' if locale == 'ar' else 'Phone number — local preview only'
    submit = hero.select_one('.offer-visitors-prefill__button')
    submit['type'] = 'button'
    submit['data-local-action'] = 'preview-only'
    submit['data-local-field'] = 'submit-preview'
    submit.attrs.pop('disabled', None)
    for link in hero.select('a[href]'):
        if 'Priv' in link['href'] or '/pdf/' in link['href']:
            link['href'] = collector.local_asset(link['href'], evidence['sourceUrl'], assets, failures)
        elif link['href'].startswith('https://b2b.qic.online'):
            link['href'] = '#'
            link['data-local-action'] = 'visitor-corporate-boundary'
            link.attrs.pop('target', None)
    if failures:
        raise RuntimeError(failures)
    path = ROOT / f'client/src/lib/products/visitors/{locale}.html'
    page = BeautifulSoup(path.read_text(), 'html.parser')
    main = page.select_one('main')
    page.select_one('.offer-visitors-prefill').replace_with(hero)
    for attr in list(main.attrs):
        if attr.startswith('data-v-'):
            del main[attr]
    for key, value in evidence['mainAttrs']:
        main[key] = value
    main['data-product-id'] = 'visitors'
    main['lang'] = locale
    main['dir'] = 'rtl' if locale == 'ar' else 'ltr'
    path.write_text(str(page).strip() + '\n')
    return {'locale': locale, 'source': evidence['sourceUrl'], 'branch': evidence['branch'], 'html': str(path.relative_to(ROOT)), 'assets': assets, 'failures': failures}


if __name__ == '__main__':
    rows = [install(locale) for locale in ['ar', 'en']]
    (OUT / 'manifest.json').write_text(json.dumps(rows, ensure_ascii=False, indent=2) + '\n')
    print('Observed heroes installed in both locales with original DS component scopes.')
