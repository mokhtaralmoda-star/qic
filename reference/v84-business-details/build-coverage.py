#!/usr/bin/env python3
"""Build business/{ar,en}-coverage-selection.html and -coverage-addons.html from the
captures next.html (selection) and next2.html (add-ons). The company summary values are
blanked (the controller fills them from the RAM draft)."""
import re, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
src = pathlib.Path(__file__).parent
help_all = (src / "help-body.html").read_text().split("\n=====\n")[0]
help_all = help_all.replace('class="ds-modal ds-modal--center" data-test="ModalQC"',
    'class="ds-modal ds-modal--center" data-test="ModalQC" data-local-help-modal="" style="display: none;"')
help_all = help_all.replace('target="_blank"', 'target="_blank" rel="noopener noreferrer"')

def blank(app: str) -> str:
    # company summary values -> placeholders filled from the RAM draft
    app = re.sub(r'(<h6 data-v-[0-9a-f]+="" class="company-bar__details-heading heading-6">)[^<]*(</h6>)', r'\1\2', app)
    app = re.sub(r'(<div data-v-[0-9a-f]+="" class="company-bar__type text-small-medium">)[^<]*(</div>)', r'\1\2', app)
    def ps(m):
        return m.group(1) + '<p data-local-bar-address=""></p><p data-local-bar-email=""></p><p data-local-bar-phone=""></p>' + m.group(3)
    app = re.sub(r'(<div data-v-[0-9a-f]+="" class="text-small-medium">)(<p[^>]*>[^<]*</p>){3}(</div>)', ps, app, count=1)
    return app

def selection_pool() -> str:
    """All-added capture (Offices, 11 cards) + the Contractors-only 12th card; the controller shows
    the cards of the chosen business type in source order."""
    base = (src / "chain/selection-all.html").read_text()
    extra = (src / "chain/selection-contractors.html").read_text()
    arts = re.findall(r'<article data-v-[0-9a-f]+="" data-v-[0-9a-f]+="" class="coverage-card.*?</article>', extra, flags=re.S)
    last = arts[-1]
    i = base.rindex("</article>") + len("</article>")
    return base[:i] + last + base[i:]

for key, fname, step in (("coverage-selection", "next.html", "selection"), ("coverage-addons", "next2.html", "addons")):
    raw = selection_pool() if step == "selection" else (src / fname).read_text()
    app = blank(raw)
    assert "Test Co" not in app and "test@example.com" not in app and "3000 0000" not in app, key
    for loc in ("ar", "en"):
        html = app.replace('href="https://qic.online/en/business-shield"', f'href="/{loc}/business-shield"')
        out = (f'<main data-original-flow-product="business" data-product-id="business-flow-details" data-business-step="{step}" dir="ltr" lang="en">'
               f'<div class="flow-view-wrap">{html}{help_all}</div></main>\n')
        p = root / "client/src/lib/original-flows/business" / f"{loc}-{key}.html"
        p.write_text(out); print(p.name, len(out))
