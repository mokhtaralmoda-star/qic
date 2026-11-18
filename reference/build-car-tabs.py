#!/usr/bin/env python3
"""Build exact car coverage panels from a public, activated TPL capture."""
import copy
import json
import re
import sys
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
capture = Path(sys.argv[1])
live = BeautifulSoup(capture.read_text(), 'html.parser')
tpl_cards = live.select('.covered__content')[-1].find_all(recursive=False)
assert len(tpl_cards) == 3
normalized = lambda value: re.sub(r'\s+', ' ', value).strip()
heading = lambda card: normalized(card.find('h4').get_text(' ', strip=True))
en = BeautifulSoup((ROOT/'client/src/lib/products/car/en.html').read_text(), 'html.parser')
en_cards = en.select_one('.covered__content').find_all(recursive=False)
index_by_heading = {heading(card): index for index, card in enumerate(en_cards)}
order = [index_by_heading[heading(card)] for card in tpl_cards]
assert len(set(order)) == 3
signature = lambda card: [path.get('d') for path in card.select('svg path')]
for locale in ['en', 'ar']:
    soup = BeautifulSoup((ROOT/f'client/src/lib/products/car/{locale}.html').read_text(), 'html.parser')
    comprehensive = copy.deepcopy(soup.select_one('.covered__content'))
    cards = comprehensive.find_all(recursive=False)
    assert len(cards) == 12
    for index in order:
        assert signature(cards[index]) == signature(en_cards[index])
    tpl = copy.deepcopy(comprehensive)
    tpl.clear()
    for index in order:
        tpl.append(copy.deepcopy(cards[index]))
    group = f'car-{locale}-covered'
    panels = []
    for index, panel in enumerate([comprehensive, tpl]):
        panel['id'] = f'car-{locale}-tab-{index}'
        panel['data-local-tab-panel'] = group
        panel.attrs.pop('style', None)
        if index == 1:
            panel['hidden'] = ''
        else:
            panel.attrs.pop('hidden', None)
        panels.append(str(panel))
    data = {'product':'car', 'locale':locale, 'group':group, 'wrapper':'.covered__content', 'buttons':['.covered__tabs-item:nth-child(1)', '.covered__tabs-item:nth-child(2)'], 'panels':panels, 'provenance':{'source_url':'https://qic.online/en/car-insurance', 'activated_tab':'TPL', 'captured_file':capture.name, 'tpl_headings_en':[heading(card) for card in tpl_cards], 'source_card_indices':order, 'arabic_source':'Matching official Arabic cards from ar-source.html; SVG path identities verified against English cards.'}}
    (ROOT/f'reference/product-tabs/car-{locale}.json').write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n')
    print('Exact car panels', locale, 'comprehensive',len(cards),'TPL',len(order),'order',order,flush=True)
