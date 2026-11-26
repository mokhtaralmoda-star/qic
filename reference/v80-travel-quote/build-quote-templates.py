#!/usr/bin/env python3
"""v80: build the local travel-outbound quote templates (plane loader + «عرض سعرك»).
Inputs (mocked source captures, see flow7/8/9.py):
  /tmp/tr/cap9-{loc}-one/quote.html        one traveler, closed accordion
  /tmp/tr/cap9-{loc}-one/quote-winter.html add-ons row
  /tmp/tr/cap7-{loc}-two/quote.html        price-for-N-people line
  /tmp/tr/cap7-{loc}-two/quote-open.html   accordion content (traveler items)
  /tmp/tr/cap8-{loc}-one/load-01.html      FlowQuoteLoader card
Every captured sample value (names, ids, email, phone, quote number) is blanked;
the controller fills values from page RAM only.
"""
import copy
import importlib.util
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location(
    "bt", HERE.parent / "v78-travel-outbound/build-templates.py"
)
bt = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bt)

OUT = bt.OUT
SAMPLE = re.compile(
    r"Test Sample|Child Sample|Sample|test@example\.com|X0000000|Y0000000|28400000000|2320428034|3333 333\d"
)
ASSET = {
    "clouds": "/qic-product-assets/travel-quote-clouds.svg",
    "earth": "/qic-product-assets/travel-quote-earth.svg",
    "plane": "/qic-product-assets/travel-quote-plane.png",
}


def soup(path: Path):
    return bt.soup_of(path.read_text())


def build(loc: str) -> str:
    one = Path(f"/tmp/tr/cap9-{loc}-one")
    two = Path(f"/tmp/tr/cap7-{loc}-two")
    load = Path(f"/tmp/tr/cap8-{loc}-one")
    app = bt.app_of(one / "quote.html", loc)
    qc = app.select_one(".quote-qc")
    if "loading" in qc.attrs:
        del qc["loading"]
    # Information card: title + two values are set at runtime.
    app.select_one('[data-test="information-card-qc-title"]').string = ""
    for v in app.select(".info-card__content .ds-cell__value"):
        v.string = ""
    # Travelers accordion header.
    app.select_one(".insured-travelers__title").string = ""
    app.select_one(".insured-travelers__desc").string = ""
    # Coverage price.
    app.select_one(".quote-coverage-qc__price").string = ""
    # Winter sports: one item template, empty list.
    ws = app.select_one(".addons-block-qc__winter-sports")
    item = copy.copy(ws.select_one(".addons-block-qc__winter-sports-item"))
    item.select_one(".addons-block-qc__price").string = ""
    item.select_one(".addons-block-qc__price-description").string = ""
    for el in ws.find_all(recursive=False):
        el.decompose()
    # Payment rows: inclusive + total values set at runtime.
    rows = app.select(".quote-payment-qc__inner .ds-cell__value > div")
    for v in rows:
        v.string = ""
    for el in app.select("[quote-number]"):
        del el["quote-number"]
    for el in app.select("[payment-options]"):
        del el["payment-options"]
    # Checked checkmark svg (terms box) as a template; unchecked is empty.
    mark = app.select_one('[data-test="payment-block-acceptance-label"] .ds-base-checkbox__checkmark')
    check_svg = copy.copy(mark.find("svg"))
    # Add-ons row from the winter-on capture.
    w = soup(one / "quote-winter.html")
    addon_row = copy.copy(w.select(".quote-payment-qc__inner-item")[0].select(".quote-payment-qc__row")[1])
    bt.clean(addon_row)
    addon_row.select_one(".ds-cell__value > div").string = ""
    # Price for N people.
    t2 = soup(two / "quote.html")
    desc = copy.copy(t2.select_one(".quote-coverage-qc__price-desc"))
    desc.string = ""
    # Accordion content: item + row + footer.
    o2 = soup(two / "quote-open.html")
    content = copy.copy(o2.select_one(".insured-travelers .accordion-qc__content"))
    bt.clean(content)
    citem = copy.copy(content.select_one(".insured-travelers__content-item"))
    citem.select_one(".insured-travelers__content-title").string = ""
    citem.select_one(".insured-travelers__content-desc").string = ""
    opts = citem.select_one(".insured-travelers-options")
    row = copy.copy(opts.select_one(".ds-cell"))
    row.select_one(".ds-cell__title").string = ""
    row.select_one(".ds-cell__value > div").string = ""
    for el in opts.find_all(recursive=False):
        el.decompose()
    footer = copy.copy(content.select_one(".insured-travelers__content-footer"))
    for el in content.find_all(recursive=False):
        el.decompose()
    # Loader card.
    l1 = soup(load / "load-01.html")
    loader = copy.copy(l1.select_one(".flow-quote-loader"))
    bt.clean(loader)
    for img in loader.select("img"):
        img["src"] = ASSET[img["alt"]]
    loader.select_one("p").string = ""
    templates = [
        bt.template("loader", loader),
        bt.template("winter-item", item),
        bt.template("addon-row", addon_row),
        bt.template("price-desc", desc),
        bt.template("accordion-content", content),
        bt.template("content-item", citem),
        bt.template("content-row", row),
        bt.template("content-footer", footer),
        bt.template("checkmark", check_svg),
    ]
    html = bt.wrap(loc, app, templates)
    m = SAMPLE.search(html)
    if m:
        raise SystemExit(f"sample value {m.group(0)!r} left in {loc} quote")
    return html


def main() -> None:
    for loc in ("ar", "en"):
        html = build(loc)
        (OUT / f"{loc}-quote.html").write_text(html)
        print(loc, "quote", len(html))


if __name__ == "__main__":
    main()
