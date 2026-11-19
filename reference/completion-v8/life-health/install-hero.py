#!/usr/bin/env python3
"""Install the hydrated public Life & Health hero, preserving the rest of each page."""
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
    assert evidence['sourceUrl'] == f'https://qic.online/{locale}/life-health-protection'
    source = BeautifulSoup(evidence['heroHtml'], 'html.parser')
    hero = source.select_one('section.unified-offer')
    assert hero and hero.select_one('h1') and hero.select_one('.unified-offer__poster')
    assert not hero.select('.unified-offer__wrapper--skeleton,script,iframe,input,textarea,form')
    assets, failures = {}, []
    for comment in hero.find_all(string=lambda n: isinstance(n, Comment)):
        comment.extract()
    for node in hero.select('*'):
        for attr in list(node.attrs):
            if attr.startswith(('on', 'data-manus')) or attr in ('value', 'formaction', 'action', 'method'):
                node.attrs.pop(attr, None)
        for attr in ('src', 'poster'):
            if node.has_attr(attr):
                node[attr] = collector.local_asset(node[attr], evidence['sourceUrl'], assets, failures)
        if node.has_attr('srcset') and not node['srcset'].startswith('data:'):
            parts = []
            for part in node['srcset'].split(','):
                tokens = part.strip().split()
                parts.append(' '.join([collector.local_asset(tokens[0], evidence['sourceUrl'], assets, failures), *tokens[1:]]))
            node['srcset'] = ', '.join(parts)
        if node.has_attr('style'):
            node['style'] = collector.rewrite_css(node['style'], evidence['sourceUrl'], assets, failures)
        if node.name == 'img':
            node['loading'] = 'eager'
            node['fetchpriority'] = 'high'
            node['draggable'] = 'false'
    button = hero.select_one('button.unified-offer__btn')
    assert button and button.get_text(strip=True)
    button['type'] = 'button'
    button['data-local-action'] = 'scroll'
    button['data-local-target'] = 'medical-products'
    if failures:
        raise RuntimeError(failures)
    page_path = ROOT / f'client/src/lib/products/life-health/{locale}.html'
    page = BeautifulSoup(page_path.read_text(), 'html.parser')
    main = page.select_one('main[data-product-id="life-health"]')
    assert main and main.select_one('#medical-products')
    assert len(main.select('.medical-products__top-item')) == 6
    main.select_one('section.unified-offer').replace_with(hero)
    page_path.write_text(str(page).strip() + '\n')
    return {
        'locale': locale,
        'sourceUrl': evidence['sourceUrl'],
        'provenance': 'observed-hydrated-public-dom',
        'savedCapture': evidence['savedCapture'],
        'html': str(page_path.relative_to(ROOT)),
        'css': f'client/public/qic-pages/life-health-{locale}.css',
        'assets': assets,
        'failures': failures,
    }


if __name__ == '__main__':
    rows = [install(locale) for locale in ('ar', 'en')]
    (OUT / 'manifest.json').write_text(json.dumps(rows, ensure_ascii=False, indent=2) + '\n')
    print('Hydrated Life & Health heroes installed; native CSS and all six product cards preserved.')
