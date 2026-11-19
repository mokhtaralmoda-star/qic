#!/usr/bin/env python3
"""Reuse observed QIC IconQC SVG geometry. No network/service/data operations."""
from pathlib import Path
from copy import deepcopy
import json
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[4]
OUT = Path(__file__).resolve().parent
source_details = BeautifulSoup((ROOT / 'client/src/lib/original-flows/car/ar-more-details.html').read_text(), 'html.parser')
chevron_source = source_details.select_one('svg.ds-base-select__arrow')
if chevron_source is None:
    raise ValueError('Missing observed QIC chevron SVG; do not draw a replacement')
for locale in ('ar', 'en'):
    path = ROOT / f'client/src/lib/original-flows/car/recovered-{locale}-quote.html'
    soup = BeautifulSoup(path.read_text(), 'html.parser')
    plate = BeautifulSoup((ROOT / f'client/src/lib/original-flows/car/observed-{locale}-plate-number.html').read_text(), 'html.parser')
    arrow_source = plate.select_one('button svg')
    for root in soup.select('.quote-details__icon'):
        root.clear()
        root.attrs.pop('data-missing-runtime', None)
        svg = deepcopy(chevron_source)
        svg.attrs.pop('class', None)
        svg.attrs.pop('style', None)
        for node in [svg, *svg.find_all()]:
            if node.get('fill', '').startswith('var('):
                node['fill'] = 'currentColor'
        root.append(svg)
    for root in soup.select('.quote-static-icon-missing'):
        if arrow_source is None:
            raise ValueError('Missing observed source arrow; do not invent it')
        svg = deepcopy(arrow_source)
        root.replace_with(svg)
    # The source observed header has no extra language nav; language remains in
    # the clearly separate local source-screen index badge.
    for nav in soup.select('.recovered-car-language'):
        nav.decompose()
    footer = soup.select_one('.footer-widget__help-popup__btn')
    source_footer = plate.select_one('.footer-widget__help-popup__btn')
    if footer and source_footer:
        footer.replace_with(deepcopy(source_footer))
    back = soup.select_one('.flow-widget__header-return')
    if back:
        classes = [name for name in back.get('class', []) if name != 'flow-widget__header-return--rtl']
        if locale == 'ar':
            classes.append('flow-widget__header-return--rtl')
        back['class'] = classes
    path.write_text(str(soup).strip() + '\n')
manifest_path = OUT / 'manifest.json'
manifest = json.loads(manifest_path.read_text())
for screen in manifest['screens']:
    screen['missingRuntime'] = [note for note in screen['missingRuntime'] if 'Chevron' not in note and 'chevron' not in note and 'icon geometry' not in note and 'narrow-arrow' not in note]
manifest['observedIconSources'] = ['client/src/lib/original-flows/car/ar-more-details.html', 'client/src/lib/original-flows/car/observed-ar-plate-number.html', 'client/src/lib/original-flows/car/observed-en-plate-number.html']
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
print('Reused original observed chevron and directional arrow geometry; no replacement drawing.')
