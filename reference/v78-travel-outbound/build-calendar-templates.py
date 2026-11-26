"""v79: add vue-datepicker menu templates (captured from the original via /tmp/tr/flow5.py)
to the travel personal-information and insured-travelers local templates. Rerunnable."""
import re
from bs4 import BeautifulSoup, Comment

ROOT = "/home/ubuntu/qichome/client/src/lib/original-flows/travel"
CAP = "/tmp/tr/cap5-{loc}/{tag}-menu.html"


def first(html):
    return BeautifulSoup(html.split("<!--SPLIT-->")[0], "html.parser")


def strip_comments(node):
    for c in node.find_all(string=lambda t: isinstance(t, Comment)):
        c.extract()


for loc in ("ar", "en"):
    base = first(open(CAP.format(loc=loc, tag="c-open")).read())
    wrap = base.select_one(".dp__outer_menu_wrap")
    rowgroup = wrap.select_one('.dp__calendar[role="rowgroup"]')
    rowgroup.clear()
    wrap["style"] = ""
    for btn in wrap.select("[data-dp-element^=overlay-]"):
        btn["aria-label"] = ""
        for t in list(btn.strings):
            t.replace_with("")
    menu = str(wrap)

    def overlay(tag):
        s = first(open(CAP.format(loc=loc, tag=tag)).read())
        ov = s.select_one(".dp__overlay")
        cont = ov.select_one(".dp__overlay_container")
        for row in cont.select(".dp__overlay_row"):
            row.decompose()
        strip_comments(ov)
        return str(ov)

    month = overlay("c-month-overlay")
    year = overlay("c-year-overlay")
    tpl = (
        f'<template data-travel-template="cal-menu">{menu}</template>'
        f'<template data-travel-template="cal-month-overlay">{month}</template>'
        f'<template data-travel-template="cal-year-overlay">{year}</template>'
    )
    for page in ("personal-information", "insured-travelers"):
        path = f"{ROOT}/{loc}-{page}.html"
        html = open(path).read()
        html = re.sub(
            r'<template data-travel-template="cal-[a-z-]+">.*?</template>',
            "",
            html,
            flags=re.S,
        )
        i = html.rfind("</template>") + len("</template>")
        html = html[:i] + tpl + html[i:]
        assert "1991" not in tpl and "Open months overlay" not in tpl
        open(path, "w").write(html)
        print(path, len(html))
