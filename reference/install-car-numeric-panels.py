#!/usr/bin/env python3
"""Reuse the exact source DS numeric-dropdown shell; live catalog supplies all row data.

This does not claim separate screenshots of every option list. No values or service
results are fabricated: the controls replace the numeric rows from allowed GETs.
"""
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
UI = ROOT / 'client/src/lib/car-ui'
for locale in ['ar', 'en']:
    source = UI / f'{locale}-registration-date-options.html'
    if not source.exists():
        raise SystemExit(f'Missing native numeric DS shell: {source}')
    soup = BeautifulSoup(source.read_text(), 'html.parser')
    popup = soup.select_one('.ds-base-select__dropdown') or soup.select_one('.ds-base-dropdown')
    if popup is None or popup.select_one('.ds-dropdown-option') is None:
        raise SystemExit('Native DS numeric row not found')
    for stem, field in [('year-options', 'model-year-input'), ('seats-options', 'seats-input'), ('cylinders-options', 'cylinders-input')]:
        target = UI / f'{locale}-{stem}.html'
        # Actual directly captured options take precedence. Only missing generic
        # numeric shells are produced from the same shared source DS component.
        if target.exists():
            continue
        html = str(popup).replace('first-reg-date-select', field)
        target.write_text(html.rstrip() + '\n')
        print('Reused source DS numeric shell:', target.name)
