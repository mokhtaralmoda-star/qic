#!/usr/bin/env python3
"""Build client/src/lib/original-flows/business/{ar,en}-details.html from the
captured empty form (empty.html), the need-help modal (help-body.html) and the
source blank-state. Values are blank; no personal data is ever embedded."""
import re, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
src = pathlib.Path(__file__).parent
app = (src / "empty.html").read_text()
help_all = (src / "help-body.html").read_text().split("\n=====\n")[0]
# never keep captured values (blank-state capture, defensive)
app = re.sub(r'\svalue="[^"]*"', lambda m: m.group(0) if m.group(0).strip() == 'value="+974 "' else ' value=""', app)
# need-help modal is body-level in the source; keep it hidden inside main
help_all = help_all.replace('class="ds-modal ds-modal--center" data-test="ModalQC"',
    'class="ds-modal ds-modal--center" data-test="ModalQC" data-local-help-modal="" style="display: none;"')
help_all = help_all.replace('target="_blank"', 'target="_blank" rel="noopener noreferrer"')
TITLE = {"ar": "Company details | QIC", "en": "Company details | QIC"}
for loc in ("ar", "en"):
    html = app.replace('href="https://qic.online/en/business-shield"', f'href="/{loc}/business-shield"')
    out = (f'<main data-original-flow-product="business" data-product-id="business-flow-details" dir="ltr" lang="en">'
           f'<div class="flow-view-wrap">{html}{help_all}</div></main>\n')
    p = root / "client/src/lib/original-flows/business" / f"{loc}-details.html"
    p.write_text(out)
    print(p, len(out))
