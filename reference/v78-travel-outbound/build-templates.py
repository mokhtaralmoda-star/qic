#!/usr/bin/env python3
"""v78: build local travel-outbound templates from mocked source captures.

Inputs: /tmp/tr/cap-{loc}/ (flow2.py) and /tmp/tr/cap3-{loc}/ (flow3.py).
Every captured value typed by the capture script (sample names, dates, ids,
email, phone) is stripped; the controller renders values from page RAM only.
"""
import copy
import json
import re
from pathlib import Path

from bs4 import BeautifulSoup, Comment, NavigableString

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "client/src/lib/original-flows/travel"
LISTS = ROOT / "client/src/lib/product-controls/travel-outbound-lists.json"
CAP = {loc: Path(f"/tmp/tr/cap-{loc}") for loc in ("ar", "en")}
CAP3 = {loc: Path(f"/tmp/tr/cap3-{loc}") for loc in ("ar", "en")}
SAMPLE_TEXT = re.compile(
    r"Test Sample|Child Sample|test@example\.com|X0000000|Y0000000|\+974 3333 333\d"
)
FLAG = "/qic-product-assets/a77dffc9a4c7682e2a85.svg"


def soup_of(text: str) -> BeautifulSoup:
    return BeautifulSoup(text, "lxml")


def frag(html: str):
    """Parse a fragment and return its first element."""
    s = BeautifulSoup(html, "lxml")
    body = s.body or s
    return next(c for c in body.children if getattr(c, "name", None))


def clean(node) -> None:
    for c in node.find_all(string=lambda t: isinstance(t, Comment)):
        c.extract()
    for t in node.find_all(["script", "noscript"]):
        t.decompose()
    for inp in node.find_all("input"):
        if inp.get("type") in ("radio", "checkbox"):
            continue
        inp["value"] = ""
        if "value" in inp.attrs:
            del inp["value"]
    for img in node.find_all("img"):
        if "flags/Country=qa.svg" in (img.get("src") or ""):
            img["src"] = FLAG
    for a in node.find_all("a"):
        href = a.get("href") or ""
        if href.startswith("/pdf/"):
            a["href"] = "https://qic.online" + href
            a["target"] = "_blank"
            a["rel"] = "noopener noreferrer"


def app_of(path: Path, loc: str):
    s = soup_of(path.read_text())
    app = s.select_one("#app")
    clean(app)
    logo = app.select_one("a.flow-header-qc__logo")
    if logo is not None:
        logo["href"] = f"https://qic.online/{loc}/travel-insurance"
        logo["target"] = "_blank"
        logo["rel"] = "noopener noreferrer"
    return app


def assert_no_sample(text: str, where: str) -> None:
    m = SAMPLE_TEXT.search(text)
    if m:
        raise SystemExit(f"sample value {m.group(0)!r} left in {where}")


def wrap(loc: str, app, templates: list[str]) -> str:
    cls = "rtl" if loc == "ar" else ""
    dirv = "rtl" if loc == "ar" else "ltr"
    tpl = "".join(templates)
    return (
        f'<main class="{cls}" data-original-flow-product="travel" '
        f'data-product-id="travel-flow-contacts" dir="{dirv}" lang="{loc}">\n'
        f"{app}\n{tpl}"
        '<div class="intercom-lightweight-app"></div></main>\n'
    )


def template(name: str, html) -> str:
    return f'<template data-travel-template="{name}">{html}</template>'


def blank_text(node) -> None:
    for t in list(node.find_all(string=True)):
        if isinstance(t, NavigableString) and t.strip():
            t.replace_with("")


def build_select_plans(loc: str) -> str:
    app = app_of(CAP[loc] / "select-plans.html", loc)
    info = app.select_one('[data-test="information-card-content"]')
    info["data-travel-summary"] = ""
    # Tooltip markup (first container only), header text set at runtime.
    tip = copy.copy(
        soup_of((CAP[loc] / "tooltip0.html").read_text()).select_one(
            ".ds-tooltip-directive-container"
        )
    )
    clean(tip)
    tip["style"] = "opacity: 1; transition: opacity 0.2s; position: fixed; z-index: 10000;"
    tip.select_one(".ds-tooltip__header").string = ""
    # Coverage drawer: first modal of the captured split list.
    modal_text = (CAP[loc] / "modal.html").read_text().split("\n<!--SPLIT-->\n")[0]
    modal = frag(modal_text)
    clean(modal)
    templates = [template("tooltip", tip), template("covers-modal", modal)]
    html = wrap(loc, app, templates)
    assert_no_sample(html, f"{loc} select-plans")
    return html


def flow_card(app):
    return app.select_one("div.ds-wrapper.flow-card")


def build_personal_information(loc: str) -> str:
    app = app_of(CAP[loc] / "personal-information.html", loc)
    html = wrap(loc, app, shared_templates(loc))
    assert_no_sample(html, f"{loc} personal-information")
    return html


def shared_templates(loc: str) -> list[str]:
    # Errors list (with source data-v) from the empty-submit capture.
    s = soup_of((CAP[loc] / "personal-information-errors.html").read_text())
    ul = copy.copy(s.select_one("ul.ds-errors-list"))
    clean(ul)
    for li in ul.select("li")[1:]:
        li.decompose()
    ul.select_one("li").string = ""
    # Dropdown + one option + empty list (teleported markup, no data-v).
    dd = frag((CAP3[loc] / "dd-nat-open.html").read_text())
    clean(dd)
    inner = dd.select_one(".ds-base-dropdown__inner")
    options = inner.select(".ds-dropdown-option")
    option = copy.copy(options[0])
    for o in options:
        o.decompose()
    dd["data-test"] = ""
    dd["style"] = ""
    option.select_one(".ds-dropdown-option__label").string = ""
    empty = frag((CAP3[loc] / "dd-nat-empty.html").read_text()).select_one(
        ".ds-base-dropdown__empty-list"
    )
    clean(empty)
    return [
        template("errors", ul),
        template("dropdown", dd),
        template("dropdown-option", option),
        template("dropdown-empty", empty),
    ]


def build_insured_travelers(loc: str) -> str:
    app = app_of(CAP3[loc] / "it-1.html", loc)
    cards = app.select_one(".travelers-qc__cards")
    # Card template: the expanded added traveler (chevron, remove, edit, rows).
    s = soup_of((CAP3[loc] / "it-2-open1.html").read_text())
    card = copy.copy(s.select_one('[data-test="traveler-card-1"]'))
    clean(card)
    card.select_one("p.heading-6").string = ""
    options = card.select_one(".insured-travelers-options")
    rows = options.select(":scope > .ds-cell")
    row = copy.copy(rows[0])
    for r in rows:
        r.decompose()
    row.select_one(".ds-cell__title").string = ""
    row.select_one(".ds-cell__value > div").string = ""
    for el in cards.find_all(recursive=False):
        el.decompose()
    # Delete confirmation (inline inside the accordion content).
    rm = frag((CAP[loc] / "remove-modal.html").read_text().split("\n<!--SPLIT-->\n")[0])
    clean(rm)
    # Sub-views: whole flow-cards.
    views = {}
    for name, path in (
        ("view-add", CAP[loc] / "add-traveler.html"),
        ("view-edit-traveler", CAP[loc] / "edit-traveler.html"),
        ("view-edit-holder", CAP[loc] / "edit-holder.html"),
    ):
        view_app = app_of(path, loc)
        fc = copy.copy(flow_card(view_app))
        views[name] = fc
    templates = [
        template("card", card),
        template("row", row),
        template("delete", rm),
        *[template(k, v) for k, v in views.items()],
        *shared_templates(loc),
    ]
    html = wrap(loc, app, templates)
    assert_no_sample(html, f"{loc} insured-travelers")
    return html


def lists() -> dict:
    out = {}
    for loc in ("ar", "en"):
        nat = json.loads((CAP[loc] / "api-findnationalities.json").read_text())["list"]
        out[f"nationalities_{loc}"] = [
            [n["nationalityCode"], n["nationalityName"], n["searchString"], int(n["popularOutbound"] or 0)]
            for n in nat
        ]
        rel = json.loads((CAP[loc] / "api-getlists_relations.json").read_text())["list"]
        out[f"relations_{loc}"] = [
            [r["code"], r["descAr"] if loc == "ar" else r["desc"]] for r in rel
        ]
    return out


def main() -> None:
    for loc in ("ar", "en"):
        for name, fn in (
            ("select-plans", build_select_plans),
            ("personal-information", build_personal_information),
            ("insured-travelers", build_insured_travelers),
        ):
            html = fn(loc)
            (OUT / f"{loc}-{name}.html").write_text(html)
            print(loc, name, len(html))
    LISTS.write_text(json.dumps(lists(), ensure_ascii=False, separators=(",", ":")) + "\n")
    print("lists", LISTS.stat().st_size)


if __name__ == "__main__":
    main()
