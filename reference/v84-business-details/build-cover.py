#!/usr/bin/env python3
"""Build business/{ar,en}-cover-<route>.html and {ar,en}-result.html from the captures of the
original cover-detail pages (chain/NN-<route>.html, x-prop-*.html, R-result.html).
Personal / fake values are blanked, sidebar lists become prototypes the controller fills."""
import re, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
src = pathlib.Path(__file__).parent
chain = src / "chain"
help_all = (src / "help-body.html").read_text().split("\n=====\n")[0]
help_all = help_all.replace('class="ds-modal ds-modal--center" data-test="ModalQC"',
    'class="ds-modal ds-modal--center" data-test="ModalQC" data-local-help-modal="" style="display: none;"')
help_all = help_all.replace('target="_blank"', 'target="_blank" rel="noopener noreferrer"')

ROUTES = [
    ("property-all-risks", "00-property-all-risks.html"),
    ("cybersecurity", "01-cybersecurity.html"),
    ("third-party-liability", "02-third-party-liability.html"),
    ("business-interruption", "03-business-interruption.html"),
    ("money-insurance", "04-money-insurance.html"),
    ("fidelity-guarantee", "05-fidelity-guarantee.html"),
    ("group-personal-accident", "06-group-personal-accident.html"),
    ("workmen-compensation", "07-workmen-compensation.html"),
    ("other", "08-other.html"),
]

def rd(name): return (chain / name).read_text()

def balanced(html, start):
    """Return the balanced <div ...>...</div> starting at index `start`."""
    depth = 0
    for m in re.finditer(r"<div\b|</div>", html[start:]):
        depth += 1 if m.group(0) == "<div" else -1
        if depth == 0:
            return html[start:start + m.end()]
    raise ValueError("unbalanced")

def find_el(html, pattern, nth=0):
    ms = list(re.finditer(pattern, html))
    return balanced(html, ms[nth].start())

def blank(app):
    app = re.sub(r'(<h6 (?:data-v-[0-9a-f]+="" )+class="company-bar__details-heading heading-6">)[^<]*(</h6>)', r"\1\2", app)
    app = re.sub(r'(<div (?:data-v-[0-9a-f]+="" )+class="company-bar__type text-small-medium">)[^<]*(</div>)', r"\1\2", app)
    def ps(m):
        return m.group(1) + '<p data-local-bar-address=""></p><p data-local-bar-email=""></p><p data-local-bar-phone=""></p>' + m.group(3)
    app = re.sub(r'(<div (?:data-v-[0-9a-f]+="" )+class="text-small-medium">)(<p[^>]*>[^<]*</p>){3}(</div>)', ps, app, count=1)
    return app

def scrub(html):
    """Remove error state and values from a captured fragment."""
    html = html.replace(" ds-base-input__wrapper--error", "").replace(" ds-base-input__label--error", "")
    html = html.replace(" ds-base-radio-button--error", "").replace(" ds-base-radio-button--checked", "")
    html = html.replace(" ds-base-checkbox__input--error", "").replace(" property-form__checkbox-item--error", "")
    html = re.sub(r'<ul (?:data-v-[0-9a-f]+="" )+(?:data-v-[0-9a-f]+="" )+class="ds-errors-list[^"]*">.*?</ul>', "", html, flags=re.S)
    html = re.sub(r'<ul[^>]*class="ds-errors-list[^"]*">.*?</ul>', "", html, flags=re.S)
    html = re.sub(r' (checked|disabled)=""(?=[ >])', lambda m: "" if m.group(1) == "checked" else m.group(0), html)
    html = re.sub(r' ds-base-input__(wrapper|field)--(filled|focus)', "", html)
    html = re.sub(r' style=""', "", html)
    return html

def sidebar(app):
    """Included coverage + add-ons lists -> prototypes."""
    protos = {}
    lis = re.findall(r'<li (?:data-v-[0-9a-f]+="" )+class="flow-coverage__bar-item">.*?</li>', app, flags=re.S)
    def name_of(li): return re.search(r"<p[^>]*>([^<]*)</p>", li).group(1)
    done = next(li for li in lis if "margin-inline-start: auto;\"><svg" in li)
    prog = next(li for li in lis if "flow-coverage__bar-item-progress" in li)
    todo = next(li for li in lis if "flow-coverage__bar-item-not-started" in li)
    addon = next((li for li in lis if "</p><svg" in li), None)
    protos["done"] = done.replace(name_of(done), "{{name}}")
    protos["progress"] = prog.replace(name_of(prog), "{{name}}")
    protos["todo"] = todo.replace(name_of(todo), "{{name}}")
    protos["addon"] = addon.replace(name_of(addon), "{{name}}") if addon else None
    return protos

def main():
    base = rd("01-cybersecurity.html")  # has all three + add-on prototypes
    protos = sidebar(base)
    if not protos["addon"]:
        protos["addon"] = sidebar(rd("00-property-all-risks.html"))["addon"]
    assert protos["addon"], "addon proto"
    proto_html = "".join(
        f'<template data-local-proto="{k}">{v}</template>' for k, v in protos.items())

    def finish(app, route, extra=""):
        app = blank(app)
        # sidebar lists -> empty ul to fill
        app = re.sub(
            r'(<div (?:data-v-[0-9a-f]+="" )+class="flow-coverage__bar-overview text-small-medium">Included coverage</div>)<ul data-v-[0-9a-f]+="">.*?</ul>',
            r'\1<ul data-v-0="" data-local-cover-list=""></ul>', app, count=1, flags=re.S) if False else app
        # generic: replace first <ul> after 'Included coverage'
        i = app.find("Included coverage")
        j = app.find("<ul", i)
        k = app.find("</ul>", j) + len("</ul>")
        ul_open = app[j:app.find(">", j) + 1]
        app = app[:j] + ul_open.replace("<ul", "<ul data-local-cover-list=\"\"") + "</ul>" + app[k:]
        # add-ons list
        a = app.find(">Add-ons<")
        if a != -1:
            j = app.find("<ul", a); k = app.find("</ul>", j) + len("</ul>")
            ul_open = app[j:app.find(">", j) + 1]
            app = app[:j] + ul_open.replace("<ul", "<ul data-local-addon-list=\"\"") + "</ul>" + app[k:]
            w = app.rfind('<div', 0, app.rfind('<div', 0, a))
            app = app[:w] + app[w:].replace("<div", '<div data-local-addon-wrap=""', 1)
        app = re.sub(r'(<div[^>]*class="flow-view)', r'\1', app, count=1)
        return app, proto_html + extra

    pages = {}
    for route, fname in ROUTES:
        app = rd(fname)
        app = scrub(app) if route != "other" else app
        extra = ""
        if route == "property-all-risks":
            # --- templates for the property form machinery
            form = find_el(app, r'<div (?:data-v-[0-9a-f]+="" )+class="property-container"')
            assert "property-form" in form
            form = scrub(form)
            form = re.sub(r'(data-test="property-occupancy-select-input"[^>]*value=")[^"]*"', r'\1"', form)
            form = form.replace(" ds-base-input__wrapper--filled", "").replace(" ds-base-input__field--filled", "")
            # rows
            saved = rd("x-prop-saved2.html")
            row = find_el(saved, r'<div (?:data-v-[0-9a-f]+="" )+class="property-container"')
            row = re.sub(r'(<span[^>]*ds-base-badge__text">)\d+(</span>)', r"\1{{n}}\2", row)
            row = re.sub(r'(<h6[^>]*property__title[^>]*>)[^<]*(</h6>)', r"\1{{title}}\2", row)
            row = re.sub(r'(<p[^>]*property__subtitle[^>]*>)[^<]*(</p>)', r"\1{{sub}}\2", row)
            add2 = rd("x-prop-add2.html")
            header = find_el(add2, r'<div (?:data-v-[0-9a-f]+="" )+class="property-container__header"')
            header = re.sub(r"Property 2 of 2", "{{title}}", header)
            header = header.replace("remove-property-1-button", "remove-property-{{i}}-button")
            rm = rd("x-prop-removed2.html")
            rmbar = find_el(rm, r'<div (?:data-v-[0-9a-f]+="" )+class="property-container__remove"')
            stock = find_el(rd("x-prop-stock-add.html"), r'<div (?:data-v-[0-9a-f]+="" )+class="property-form__item"')
            other = find_el(rd("x-prop-other-add.html"), r'<div (?:data-v-[0-9a-f]+="" )+class="property-form__item"', 1)
            stock, other = scrub(stock), scrub(other)
            excel = find_el(rd("x-prop-excel.html"), r'<article', 0) if False else re.search(r'<article (?:data-v-[0-9a-f]+="" )+class="coverage-download".*?</article>', rd("x-prop-excel.html"), flags=re.S).group(0)
            footer = re.search(r'<footer (?:data-v-[0-9a-f]+="" )+class="property-details__footer">.*?</footer>', app, flags=re.S)
            assert footer, "property footer"
            extra += "".join(f'<template data-local-tpl="{k}">{v}</template>' for k, v in {
                "form": form, "row": row, "header": header, "removebar": rmbar,
                "stock": stock, "other": other, "excel": excel}.items())
            # empty the form container
            fc = re.search(r'<div (?:data-v-[0-9a-f]+="" )+class="property-details__form-container">', app)
            whole = balanced(app, fc.start())
            open_tag = whole[:whole.find(">") + 1]
            app = app.replace(whole, open_tag + "</div>", 1)
        if route == "money-insurance":
            safe = find_el(app, r'<div (?:data-v-[0-9a-f]+="" )+class="money-insurance__safe"')
            safe = scrub(safe)
            diff = rd("A-04-money-insurance-diffaddr.html")
            hdr = rd("A-04-money-insurance-safeadded.html")
            sh = find_el(hdr, r'<div (?:data-v-[0-9a-f]+="" )+class="money-insurance__safe-header"')
            loc = find_el(diff, r'<div (?:data-v-[0-9a-f]+="" )+class="money-insurance__form-el money-insurance__form-el--full"><div (?:data-v-[0-9a-f]+="" )+data-test="money-insurance-safe-different-location')
            loc = scrub(re.sub(r'(<input[^>]*data-test="money-insurance-safe-different-location-input-0"[^>]*value=")[^"]*"', r'\1"', loc))
            sh = sh.replace("Safe #1", "Safe #{{n}}")
            extra += "".join(f'<template data-local-tpl="{k}">{v}</template>' for k, v in {"safe": safe, "safehead": sh, "location": loc}.items())
            # keep a single safe (remove extras from the capture, if any)
        if route == "third-party-liability" or True:
            acc = rd("x-prop-acc-yes.html")
            yes = find_el(acc, r'<div (?:data-v-[0-9a-f]+="" )+class="accident-experience__wrapper accident-experience__wrapper--wide"')
            extra += f'<template data-local-tpl="accident-yes">{scrub(yes)}</template>'
        if route == "other":
            # card pool: the 3 captured cards + professional indemnity cloned from the first
            cards = re.findall(r'<article (?:data-v-[0-9a-f]+="" )+class="coverage-download">.*?</article>', app, flags=re.S)
            assert len(cards) == 3, len(cards)
            names = ["Machinery breakdown", "Electronic equipment breakdown", "Contractors plant &amp; equipment"]
            prof = cards[0].replace("Machinery breakdown", "Professional indemnity")
            order = [cards[0], cards[1], prof, cards[2]]
            keys = ["machinery", "electronic", "professional", "contractors-plant"]
            pool = "".join(c.replace("<article ", f'<article data-local-other="{k}" ', 1) for c, k in zip(order, keys))
            app = app.replace("".join(cards), pool, 1)
        out_app, tail = finish(app, route, extra)
        pages[route] = (out_app, tail)

    # result
    res = rd("R-result.html")
    res = blank(res)
    res = re.sub(r'(<img[^>]*insurance-result[^>]*>)', r"\1", res)
    i = res.find("Included coverage"); j = res.find("<ul", i); k = res.find("</ul>", j) + len("</ul>")
    ul_open = res[j:res.find(">", j) + 1]
    res = res[:j] + ul_open.replace("<ul", '<ul data-local-cover-list=""') + "</ul>" + res[k:]
    res = res.replace('<div class="company-bar__footer-inner"></div>', '<div class="company-bar__footer-inner"></div>')
    pages["result"] = (res, proto_html)

    for route, (app, tail) in pages.items():
        for loc in ("ar", "en"):
            html = re.sub(r'href="https://qic\.online/en/business-shield"', f'href="/{loc}/business-shield"', app)
            html = html.replace('href="https://api.whatsapp.com', 'href="https://api.whatsapp.com')
            assert "Test Co" not in html and "test@example.com" not in html and "3000 0000" not in html, route
            step = "result" if route == "result" else "cover"
            cover_attr = "" if route == "result" else f' data-business-cover="{route}"'
            outp = (f'<main data-original-flow-product="business" data-product-id="business-flow-details" '
                    f'data-business-step="{step}"{cover_attr} dir="ltr" lang="en">'
                    f'<div class="flow-view-wrap">{html}{tail}{help_all}</div></main>\n')
            key = "result" if route == "result" else f"cover-{route}"
            p = root / "client/src/lib/original-flows/business" / f"{loc}-{key}.html"
            p.write_text(outp); print(p.name, len(outp))

main()
