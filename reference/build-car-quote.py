"""Build observed car quote templates (v96): {comp,tpl,tplplus} x {ar,en}.

Source: reference/car-quote-observed/qc-<plan>-<loc>-init.html, captured from the
original quote page with fake data (Toyota Camry 2026). The page's scoped-style
hashes match car-observed-quote-<loc>.css (same build, collected together).

Every dynamic value (car title, period, car/holder rows, prices, totals) is blanked
and tagged with data-q="..." so car-quote-controls.ts can fill it from RAM state.
Static source copy (labels, English cover texts, coins, plan names) is kept as is.
"""
import re
from pathlib import Path

from bs4 import BeautifulSoup

ROOT = Path("/home/ubuntu/qichome")
CAP = ROOT / "reference/car-quote-observed"
OUT = ROOT / "client/src/lib/original-flows/car"

ADDON_KEYS = {
    "e175b85c-f429-4a21-97ca-225556b35dff": "ppf",
    "cbd74f39-d9c2-4485-9b53-ff948e8d703d": "roadside",
    "d3e46b38-9e7a-8df9-eb7a-fe7c3d26d867": "life",
    "868691bd-7134-44ce-b407-a56ba679fa72": "offroad",
    "8369b8b9-bb6b-46c9-9f23-68cdc048e357": "natural",
    "3a5dc842-497f-48cb-b38a-967e7e6cca8e": "personal",
    "23efc13b-dd92-4e3e-8557-e0f8cf143b63": "replacement",
    "b1c24f16-7c58-7ad7-cf5e-ac5f1d04d645": "desert",
    "ca0900e6-789c-4345-beeb-484fa22d4aed": "gcc",
}
CAR_ROWS = [
    "plate",
    "plate-type",
    "chassis",
    "shape",
    "usage",
    "seats",
    "cylinders",
    "vehicle-type",
    "first-year",
    "car-value",
]
HOLDER_ROWS = ["name", "qid", "dob", "gender", "mobile", "email"]
# Static rows keep the source copy for these (the source shows the API text).
APPLE_LOGO = (
    '<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="#fff" '
    'style="margin-inline-end:4px"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>'
)


def tag(el, key):
    el["data-q"] = key
    el.clear()


def build(plan, loc):
    src = (CAP / f"qc-{plan}-{loc}-init.html").read_text()
    soup = BeautifulSoup(src.replace("<!---->", ""), "html.parser")
    widget = soup.select_one(".flow-widget")
    for node in widget.select("script, style, noscript"):
        node.decompose()
    for node in widget.select('.flow-card[style*="display: none"]'):
        node.decompose()
    for node in widget.select(".recaptcha-badge--hidden"):
        node.decompose()

    back = widget.select_one(".flow-widget__header-return")
    back["data-original-flow-back"] = f"/{loc}/car-insurance/flow/policy-date"
    logo = widget.select_one("a.flow__logo-link")
    logo["href"] = f"/{loc}/car-insurance"
    logo["data-original-flow-logo"] = ""

    # top card
    tag(widget.select_one(".quote-policy__title bdi"), "car-title")
    tag(widget.select_one(".quote-policy__value"), "period")

    # details accordions
    cards = widget.select(".quote-details")
    assert len(cards) == 2, (plan, loc, len(cards))
    for card, keys in zip(cards, (CAR_ROWS, HOLDER_ROWS)):
        rows = card.select(".quote-details__row")
        if plan != "comp" and card is cards[0]:
            keys = [k for k in keys if k != "car-value"]
        assert len(rows) == len(keys), (plan, loc, len(rows), len(keys))
        for row, key in zip(rows, keys):
            value = row.select_one(".quote-details__value")
            value["data-q"] = f"row:{key}"
            if key != "plate-type":
                value.clear()
        card["data-q-details"] = "car" if card is cards[0] else "holder"

    # inclusive covers
    inc = widget.select_one(".quote-includes")
    tag(inc.select_one(".quote-card__price span"), "inclusive-price")
    ded = inc.select_one(".quote__desc span")
    if ded is not None:
        tag(ded, "deductible")
    inc["data-q-section"] = "includes"

    # add-ons
    seen = []
    for acc in widget.select('.accordion[data-test^="quote-addon-"]'):
        uid = acc["data-test"][len("quote-addon-") :]
        key = ADDON_KEYS[uid]
        seen.append(key)
        acc["data-q-addon"] = key
        tag(acc.select_one(".quote-addon__price"), f"addon-price:{key}")
        acc.select_one(".ds-base-toggle__input").attrs.pop("checked", None)
    widget_addons = widget.select("[data-q-addon]")
    assert len(widget_addons) == len(seen)

    # tpl upsell
    upsell = widget.select_one('[data-test="tpl-plus-upsell"]')
    if upsell is not None:
        price = upsell.select_one(".tpl-plus-upsell__price")
        price["data-q"] = "upsell-price"
        upsell.select_one('input[type="checkbox"]').attrs.pop("checked", None)

    if upsell is not None:
        # In-place upgrade (source): TPL -> TPL Plus label, price and own-damage cover.
        plus = BeautifulSoup(
            (CAP / f"qc-tplplus-{loc}-init.html").read_text().replace("<!---->", ""),
            "html.parser",
        )
        alt = plus.select_one(".quote-policy__tariff").get_text(strip=True)
        widget.select_one(".quote-policy__tariff")["data-q-alt"] = alt
        widget.select_one(".checkout-row > span:first-child")["data-q-alt"] = alt
        cover = plus.select_one(".quote-includes .quote__accordion > .accordion")
        cover = BeautifulSoup(str(cover), "html.parser").find()
        cover["hidden"] = ""
        cover["style"] = "display:none"
        cover["data-q-upsell-cover"] = ""
        widget.select_one(".quote-includes .quote__accordion").insert(0, cover)

    # checkout
    row = widget.select_one(".checkout-row")
    row["data-q-checkout-plan"] = ""
    tag(row.select_one('span[dir="ltr"]'), "plan-price")
    total = widget.select_one(".checkout-total-price")
    tag(total.select_one('.checkout-total-price__row[dir="ltr"]'), "total")
    widget.select_one(".quote__checkout-list")["data-q-checkout-list"] = ""
    tabs = widget.select(".ds-base-tabs .ds-tab")
    for tab in tabs:
        cap = tab.select_one(".ds-tab__caption")
        if cap is not None:
            cap["data-q"] = "tab-caption:" + tab["data-test"].rsplit("-", 1)[1]
            cap.clear()
    # inputs
    for radio in widget.select('input[name="card"]'):
        radio.attrs.pop("style", None)
    ap = widget.select_one("input#AP")
    ap["checked"] = ""
    terms = widget.select_one("#termsAndConditions")
    terms["checked"] = ""

    # Apple Pay: the source mounts Apple's web component; render the same black button.
    pay_wrap = widget.select_one(".quote__btn-group-inner > div:not([class])")
    apple = widget.select_one("apple-pay-button")
    label = "Pay"
    button = soup.new_tag(
        "div",
        attrs={
            "class": "local-apple-pay-button",
            "data-q-apple-pay": "",
            "role": "button",
            "tabindex": "0",
            "aria-label": "Apple Pay",
            "style": (
                "display:flex;align-items:center;justify-content:center;width:100%;"
                "height:64px;box-sizing:border-box;border-radius:12px;background:#000;"
                "color:#fff;cursor:pointer;font:500 24px/1 -apple-system,BlinkMacSystemFont,"
                "'SF Pro Text','Helvetica Neue',Arial,sans-serif;direction:ltr;"
            ),
        },
    )
    button.append(BeautifulSoup(APPLE_LOGO, "html.parser"))
    button.append(label)
    apple.replace_with(button)
    buy = widget.select_one(".quote__btn-group-inner button.ds-base-button")
    buy["data-q-buy"] = ""
    buy["style"] = "width: 100%; display: none;"
    pay_wrap["data-q-apple-wrap"] = ""

    terms_link = widget.select_one('[data-test="terms-conditions-link"]')
    terms_link["data-q-href"] = terms_link["href"]
    terms_link["target"] = "_blank"
    terms_link["rel"] = "noopener"

    # keep the source "terms" link inert-safe
    for a in widget.select("a[href]"):
        href = a["href"]
        if href.startswith("https://qic.online"):
            a["href"] = href.replace("https://qic.online", "")

    main = soup.new_tag(
        "main",
        attrs={
            "class": "",
            "data-original-flow-product": "car",
            "data-original-flow-step": "quote",
            "data-product-id": "car-flow-quote",
            "data-quote-plan": plan,
            "data-source-observed": "true",
            "data-source-provenance": "observed",
            "dir": "rtl" if loc == "ar" else "ltr",
            "lang": loc,
        },
    )
    app = soup.new_tag("div", attrs={"data-v-app": "", "id": "app"})
    app.append(widget)
    main.append(app)
    html = str(main)
    html = re.sub(r"\s+style=\"\"", "", html)
    # Serve the few remote images from our own public folder.
    for old, new in (
        ("/web-cdn/qatar/loyalty/images/coin.", "/qic-quote-assets/coin."),
        (
            "https://static.qic.online/apps/motor-qatar-car/d87c5cb9/assets/payment_mastercard-9gd4HH6P.svg",
            "/qic-quote-assets/payment_mastercard.svg",
        ),
        (
            "https://static.qic.online/apps/motor-qatar-car/d87c5cb9/assets/payment_amex-NcA8F3rA.svg",
            "/qic-quote-assets/payment_amex.svg",
        ),
    ):
        html = html.replace(old, new)
    path = OUT / f"observed-{loc}-quote-{plan}.html"
    path.write_text(html + "\n")
    return path, len(html), seen


if __name__ == "__main__":
    for plan in ("comp", "tpl", "tplplus"):
        for loc in ("ar", "en"):
            path, size, seen = build(plan, loc)
            print(path.name, size, seen)
