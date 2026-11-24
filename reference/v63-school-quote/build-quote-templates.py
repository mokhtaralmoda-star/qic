#!/usr/bin/env python3
"""Build school-fees Quote templates (EN/AR) from the captured personal-details
templates plus the public school-fees-flow bundle structure (source-notes.md).

Source components reproduced (scope ids from the bundle):
  FlowQuoteView 16c672ca, FlowSection 6a3d78b1, FlowQuoteWidget 8bf898f3,
  LinkWithIcon 5e541c65, FlowWhatCoveredAccordion 594a0561, FlowSidebar 24798597,
  FlowPaymentSidebarWidget c4d987c5, FlowPaymentOptions c0722920,
  CheckboxQC b1bd0141, ButtonQC 94fa2a1c, ScrollableElement ec4abb00, ModalQC 7664716b.
Run from the repository root:  python3 reference/v63-school-quote/build-quote-templates.py
"""
from __future__ import annotations

import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ICONS = Path(__file__).resolve().parent / "icons"
FLOWS = ROOT / "client/src/lib/original-flows/school"
PAGES = ROOT / "client/public/qic-pages"
POLICY_PDF = (
    "https://webcdn.static.qic.online/npp/school-fees/pdf/school_fees_policy-wording.pdf"
)
DIBSY = (Path(__file__).resolve().parent / "dibsy-terms.txt").read_text().strip()

ICON_SIZES = {"xxl": 40, "xl": 32, "lg": 24, "md": 20, "sm": 16, "xs": 12}
PAYMENT_SIZES = {"xxl": (68, 40), "xl": (54, 32), "lg": (40, 24), "md": (34, 20), "sm": (27, 16), "xs": (20, 12)}
PAYMENT_ICONS = {"visa", "master-card", "american-express", "apple-pay", "google-pay", "naps"}


def icon(name: str, color: str, size: str | int, scope: str, extra: str = "") -> str:
    """IconQC: inline public SVG, currentColor replaced by the requested colour."""
    raw = (ICONS / f"{name}.svg").read_text()
    view_box = re.search(r'viewBox="([^"]+)"', raw).group(1)
    inner = raw[raw.index(">", raw.index("<svg")) + 1 : raw.rindex("</svg>")]
    inner = re.sub(r"\s+", " ", inner).replace(" />", "/>").strip()
    inner = re.sub(r"<path ([^>]*?)/>", r"<path \1></path>", inner)
    inner = inner.replace('fill="currentColor"', f'fill="{color}"')
    if isinstance(size, int):
        width = height = size
    elif name in PAYMENT_ICONS:
        width, height = PAYMENT_SIZES[size]
    else:
        width = height = ICON_SIZES[size]
    return (
        f'<svg aria-hidden="true"{extra} {scope}="" fill="none" height="{height}" '
        f'style="display: inline-block; min-width: {width}px; min-height: {height}px;" '
        f'viewbox="{view_box}" width="{width}" xmlns="http://www.w3.org/2000/svg">{inner}</svg>'
    )


def strings(locale: str) -> dict[str, str]:
    # Source messages are English for both locales; AR keeps only the portal keys
    # already used by the local AR personal-details page (school.ts portal map).
    ar = locale == "ar"
    return {
        "back": " عودة" if ar else " Back",
        "quote": "Quote",
        "personal_details": "المعلومات الشخصية" if ar else "Personal details",
        "edit": "Edit",
        "parent": "Parent",
        "parent_name": "Parent's name",
        "dob": "تاريخ الميلاد" if ar else "Date of birth",
        "qid": "رقم البطاقة القطرية" if ar else "QID number",
        "qid_expiry": "QID expiry date",
        "child": "Child",
        "child_name": "Full name",
        "contact": "بيانات التواصل" if ar else "Contact details",
        "mobile": "Mobile number",
        "email": "البريد الإلكتروني" if ar else "Email",
        "coverage": "Coverage",
        "policy_wording": "Policy wording",
    }


def header_for_quote(pd: str) -> str:
    start = pd.index('<header class="flow-header')
    end = pd.index("</header>", pd.index('class="flow-header__progress"')) + len("</header>")
    header = pd[start:end]
    header = re.sub(r"--v35101968: \d+;", "--v35101968: 4;", header)
    header = re.sub(r"--v409e063c: \d+;", "--v409e063c: 3;", header)
    titles = re.findall(r'class="ds-progress-bar-named__title text-small-medium[^"]*"', header)
    for old in titles:
        header = header.replace(
            old, 'class="ds-progress-bar-named__title text-small-medium ds-progress-bar-named__title--active"', 1
        )
    segments = list(re.finditer(r'class="ds-progress-bar-named__segment[^"]*"', header))
    states = [
        "ds-progress-bar-named__segment ds-progress-bar-named__segment--completed",
        "ds-progress-bar-named__segment ds-progress-bar-named__segment--completed",
        "ds-progress-bar-named__segment ds-progress-bar-named__segment--active",
    ]
    for match, state in reversed(list(zip(segments, states))):
        header = header[: match.start()] + f'class="{state}"' + header[match.end() :]
    return header


def need_help(pd: str) -> str:
    start = pd.index('<div class="flow-need-help-container')
    end = pd.index("</div>", pd.index("Need help? Contact us")) + len("</div>")
    return pd[start:end]


def sidebar_header(pd: str) -> str:
    start = pd.index('<div class="flow-sidebar__header"')
    end = pd.index('<div class="flow-sidebar__divider"', start)
    return pd[start:end]


def coverage_items(pd: str) -> str:
    aside = pd[pd.index("<aside") :]
    start = aside.index('<ul class="what-covered-accordion__list"')
    end = aside.index("</ul>", start) + len("</ul>")
    items = aside[start:end]
    return items.replace('data-test="coverage-sidebar-what-covered-', 'data-test="quote-what-covered-')


def checkbox(box_id: str, label_html: str, outer_scope: str) -> str:
    return (
        f'<div class="ds-base-checkbox" data-test="payment-sidebar-terms-and-conditions-checkbox-root" '
        f'data-v-b1bd0141="" {outer_scope}="">'
        f'<input class="ds-base-checkbox__input ds-base-checkbox__input--small" '
        f'data-test="payment-sidebar-terms-and-conditions-checkbox" data-v-b1bd0141="" '
        f'data-school-quote-terms="" id="{box_id}" name="{box_id}" type="checkbox"/>'
        f'<label data-test="payment-sidebar-terms-and-conditions-checkbox-label" data-v-b1bd0141="" for="{box_id}">'
        f'<span class="ds-base-checkbox__checkmark" data-v-b1bd0141=""></span>{label_html}</label></div>'
    )


def terms_label() -> str:
    return (
        '<span class="text-small-medium annotation" data-school-quote-terms-text="" data-v-c4d987c5="">'
        "I agree to the "
        f'<a data-test="payment-sidebar-terms-and-conditions-link" data-v-c4d987c5="" href="{POLICY_PDF}" '
        'rel="noopener noreferrer" target="_blank">Terms &amp; Conditions</a></span>'
    )


def button(text: str, size: str, scope: str, extra_class: str = "", attrs: str = "") -> str:
    size_class = "large" if size == "lg" else "medium"
    cls = f"ds-base-button ds-base-button--{size_class} ds-base-button--primary text-medium"
    if extra_class:
        cls += f" {extra_class}"
    return (
        f'<button class="{cls}" {scope}="" data-v-94fa2a1c=""{attrs} style="width: 100%;" type="button">'
        '<div class="ds-base-button__content" data-v-94fa2a1c="">'
        f'<span class="ds-base-button__content-inner" data-v-94fa2a1c="">{text}</span>'
        + icon("arrow-narrow-right", "var(--colorIcnBtnPrimaryDefault)", "lg", "data-v-94fa2a1c")
        + "</div></button>"
    )


def google_pay_button() -> str:
    # Visual replica of pay.js createButton({buttonColor:"black", buttonType:"short",
    # buttonSizeMode:"fill"}). No Google script is loaded and nothing is requested.
    # The public google-pay icon already holds "Pay" + the four G segments; the
    # outline pill is dropped and Google's brand colours are applied.
    paths = re.findall(r'd="([^"]+)"', (ICONS / "google-pay.svg").read_text())
    pay, _pill, blue, green, yellow, red = paths
    g = "".join(
        f'<path d="{d}" fill="{fill}"></path>'
        for d, fill in ((blue, "#4285F4"), (green, "#34A853"), (yellow, "#FBBC04"), (red, "#EA4335"))
    )
    return (
        '<div class="gpay-card-info-container-fill">'
        '<button aria-label="Google Pay" class="gpay-button black short en" data-school-quote-gpay="" type="button">'
        '<svg aria-hidden="true" class="gpay-button__logo" fill="none" height="22" viewbox="6.6 7.6 26.8 10.8" width="55" '
        'xmlns="http://www.w3.org/2000/svg">'
        f'{g}<path d="{pay}" fill="#fff"></path></svg></button></div>'
    )


def personal_groups(t: dict[str, str]) -> str:
    groups = [
        (t["parent"], [("parentName", t["parent_name"]), ("parentDob", t["dob"]), ("qid", t["qid"]), ("qidExpiry", t["qid_expiry"])]),
        (t["child"], [("childName", t["child_name"]), ("childDob", t["dob"])]),
        (t["contact"], [("phone", t["mobile"]), ("email", t["email"])]),
    ]
    out = []
    for index, (title, rows) in enumerate(groups):
        items = "".join(
            '<li class="quote-element__item text-small-medium" data-v-8bf898f3="">'
            f'<span class="quote-element__item-left" data-v-8bf898f3="">{html.escape(label, quote=False)}</span>'
            f'<span class="quote-element__item-right" data-school-quote-value="{key}" data-v-8bf898f3=""></span></li>'
            for key, label in rows
        )
        out.append(
            '<div class="quote-element__content" data-v-8bf898f3="">'
            f'<div class="text-medium" data-v-8bf898f3="">{html.escape(title, quote=False)}</div>'
            f'<ul class="quote-element__list" data-v-8bf898f3="">{items}</ul></div>'
        )
        if index < len(groups) - 1:
            out.append('<div class="quote-element__divider" data-v-8bf898f3=""></div>')
    return "".join(out)


def payment_option(code: str, title: str, icons: list[str], checked: bool) -> str:
    label_class = "ds-base-radio-button" + (" ds-base-radio-button--checked" if checked else "")
    icon_html = "".join(
        '<div class="payment-options__icon" data-v-c0722920="">'
        + icon(name, "var(--colorIcnSrfTertiary)", "lg", "data-v-c0722920")
        + "</div>"
        for name in icons
    )
    return (
        '<li class="payment-options__item" data-v-c0722920="">'
        f'<label class="{label_class}" data-test="payment-options-{code}-input" data-v-c0722920="">'
        f'<input class="ds-base-radio-button__input"{" checked=\"\"" if checked else ""} data-test="payment-options-{code}-input" '
        f'name="payment-option" tabindex="-1" type="radio" value="{code}"/>'
        '<span class="ds-base-radio-button__checkmark"></span>'
        f'<span class="ds-base-radio-button__content text-medium"><span data-v-c0722920="">{title}</span></span></label>'
        f'<div class="payment-options__icon-wrapper" data-v-c0722920="">{icon_html}</div></li>'
    )


def build(locale: str) -> str:
    pd = (FLOWS / f"{locale}-personal-details.html").read_text()
    t = strings(locale)
    direction = "rtl" if locale == "ar" else "ltr"
    back = icon("arrow-narrow-left", "var(--colorTxtSrfSecondary)", "lg", "data-v-6a3d78b1")
    edit_href = f"/{locale}/school-fees/personal-details"
    quote_section = (
        '<section class="flow-section flow-quote__quote" data-test="quote" data-v-16c672ca="" '
        'data-v-6a3d78b1="" data-v-8bf898f3="">'
        '<header class="flow-section__header" data-v-6a3d78b1="">'
        f'<button class="flow-section__button-back" data-test="quote-back" data-v-6a3d78b1="" type="button">{back}{t["back"]}</button>'
        f'<h2 class="flow-section__heading heading-2" data-v-6a3d78b1="">{t["quote"]}</h2></header>'
        '<div class="quote-container" data-v-8bf898f3="">'
        '<div class="quote-element" data-v-8bf898f3="">'
        '<div class="quote-element__header" data-v-8bf898f3="">'
        f'<h5 class="heading-5" data-v-8bf898f3="">{t["personal_details"]}</h5>'
        f'<a class="link-with-icon text-medium" data-school-quote-edit="" data-v-5e541c65="" data-v-8bf898f3="" href="{edit_href}">'
        f'{t["edit"]}' + icon("edit", "var(--colorIcnBtnLinkDefault)", 16, "data-v-5e541c65") + "</a></div>"
        + personal_groups(t)
        + "</div>"
        '<div class="quote-element quote-element--gap-sm" data-v-8bf898f3="">'
        '<div class="quote-element__header" data-v-8bf898f3="">'
        f'<h5 class="heading-5" data-v-8bf898f3="">{t["coverage"]}</h5>'
        f'<a class="link-with-icon text-medium" data-v-5e541c65="" data-v-8bf898f3="" href="{POLICY_PDF}" '
        f'rel="noopener noreferrer" target="_blank">{t["policy_wording"]}'
        + icon("link-external", "var(--colorIcnBtnLinkDefault)", 16, "data-v-5e541c65")
        + "</a></div>"
        '<div class="what-covered-accordion quote-element__what-covered" data-test="quote-what-covered" '
        f'data-v-594a0561="" data-v-8bf898f3="">{coverage_items(pd)}</div>'
        "</div></div></section>"
    )
    options = (
        '<div class="payment-options" data-test="payment-sidebar-payment-optios" data-v-c0722920="" data-v-c4d987c5="">'
        '<p class="text-medium" data-v-c0722920="">Select payment method</p>'
        '<ul class="payment-options__list" data-v-c0722920="">'
        + payment_option("GP", "Google Pay", ["google-pay"], True)
        + payment_option("DC", "Qatari debit card", ["naps"], False)
        + payment_option("CC", "Credit card", ["visa", "master-card", "american-express"], False)
        + "</ul></div>"
    )
    agreement = (
        '<div class="payment-agreement" data-school-quote-agreement="" data-v-c4d987c5="">'
        '<div class="payment-agreement__checkbox" data-v-c4d987c5="">'
        + checkbox("terms-and-conditions", terms_label(), "data-v-c4d987c5")
        + "</div>"
        '<div class="payment-agreement__btn-wrapper" data-v-c4d987c5="">'
        + button("Buy Now", "lg", "data-v-c4d987c5", attrs=' data-school-quote-buy="" style-hidden=""')
        + '<div class="google-pay" data-v-c4d987c5="" id="gp-btn" style="height: 64px;">'
        + google_pay_button()
        + "</div></div>"
        '<p class="text-small-medium annotation" data-v-c4d987c5="">By continuing, you agree to our '
        '<a data-school-quote-payment-terms="" data-test="payment-sidebar-confirmation-link" data-v-c4d987c5="" '
        'href="" style="text-decoration: underline;">Payment Terms &amp; Conditions</a></p>'
        '<div class="payment-agreement__ssl" data-v-c4d987c5="">'
        + icon("lock", "var(--colorIcnSrfTertiary)", 16, "data-v-c4d987c5")
        + '<p class="text-small-medium" data-v-c4d987c5="">All payments on this page are protected by SSL</p></div></div>'
    )
    agreement = agreement.replace(' style-hidden="" style="width: 100%;"', ' style="width: 100%; display: none;"')
    mobile = (
        '<div class="scrollable-element" data-school-quote-mobile="" data-v-c4d987c5="" data-v-ec4abb00="" '
        'style="z-index: 10000; display: none;">'
        '<div class="payment-agreement-mobile" data-v-c4d987c5="">'
        '<div class="payment-agreement-mobile__header" data-v-c4d987c5="">'
        '<div class="payment-agreement-mobile__price" data-v-c4d987c5="">'
        '<span class="heading-5" data-school-quote-price="" data-v-c4d987c5="">QAR 450</span>'
        '<span class="text-small-medium annotation" data-v-c4d987c5="">Total</span></div>'
        + button("Buy Now", "md", "data-v-c4d987c5", "payment-agreement-mobile__btn", ' data-school-quote-mobile-buy=""')
        + "</div>"
        '<div class="payment-agreement__checkbox" data-v-c4d987c5="">'
        + checkbox("terms-and-conditions-mobile", terms_label(), "data-v-c4d987c5")
        + "</div></div></div>"
    )
    modal = (
        '<div class="ds-modal ds-modal--center" data-school-quote-modal="" data-test="ModalQC" data-v-7664716b="" '
        'style="display: none;">'
        '<div class="ds-modal__backdrop" data-school-quote-modal-close="" data-v-7664716b=""></div>'
        '<div class="ds-modal__inner" data-school-quote-modal-inner="" data-v-7664716b="">'
        '<div class="ds-modal__root" data-v-7664716b="">'
        '<div class="ds-modal__grabber" data-school-quote-modal-grabber="" data-v-7664716b="" style="display: none;"></div>'
        '<div class="ds-modal__header" data-v-7664716b="">'
        '<div class="ds-modal__header-title heading-4" data-v-7664716b="">Payment Terms &amp; Conditions</div></div>'
        '<div class="ds-modal__content" data-v-7664716b="">'
        f'<div class="text-regular" data-v-c4d987c5="">{html.escape(DIBSY, quote=False)}</div></div></div>'
        '<button class="ds-modal__close-btn" data-school-quote-modal-close="" data-test="ModalQC-close" data-v-7664716b="" type="button">'
        + icon("x-close", "var(--colorIcnBtnAlphaModalDefaultOnWhite)", "lg", "data-v-7664716b")
        + "</button></div></div>"
    )
    aside = (
        '<aside class="flow-sidebar" data-v-16c672ca="" data-v-24798597="" data-v-c4d987c5="">'
        + sidebar_header(pd)
        + '<div class="flow-sidebar__divider" data-v-24798597=""></div>'
        '<div class="flow-sidebar__content" data-v-24798597="">'
        '<div class="payment-total" data-v-c4d987c5="">'
        '<div class="heading-6" data-v-c4d987c5="">Total</div>'
        '<div class="heading-6" data-school-quote-price="" data-v-c4d987c5="">QAR 450</div></div></div>'
        '<div class="flow-sidebar__divider" data-v-24798597=""></div>'
        '<div class="flow-sidebar__footer" data-v-24798597="">'
        '<div class="flow-payment-sidebar" data-v-c4d987c5="">' + options + agreement + "</div>"
        + mobile
        + "</div></aside>"
    )
    body = (
        f'<main class="" data-original-flow-product="school" data-product-id="school-flow-quote" dir="{direction}" lang="{locale}">\n'
        '<div data-v-app="" id="app"><div class="flow-view" data-v-f1d94382="">'
        + header_for_quote(pd)
        + '<div class="flow-quote" data-v-16c672ca="" data-v-f1d94382=""><div class="container" data-v-16c672ca="">'
        '<div class="flow-quote__wrapper" data-v-16c672ca="">'
        + quote_section
        + aside
        + "</div></div></div>"
        + need_help(pd)
        + "</div></div>\n"
        + modal
        + '\n<div class="intercom-lightweight-app"></div></main>\n'
    )
    return body


GPAY_CSS = """
/* v63 local visual replica of the Google Pay "short/black/fill" button (pay.js is never loaded). */
main[data-product-id="school-flow-quote"] .google-pay .gpay-card-info-container-fill{display:flex;width:100%;height:100%}
main[data-product-id="school-flow-quote"] .google-pay .gpay-button{display:flex;align-items:center;justify-content:center;width:100%;height:100%;min-height:40px;padding:12px 24px;border:0;border-radius:4px;background:#000;box-shadow:none;cursor:pointer;outline:0;transition:background-color .2s}
main[data-product-id="school-flow-quote"] .google-pay .gpay-button:hover{background:#3c4043}
main[data-product-id="school-flow-quote"] .google-pay .gpay-button:focus-visible{box-shadow:0 0 0 3px #a0c3ff}
main[data-product-id="school-flow-quote"] .google-pay .gpay-button__logo{display:block;height:24px;width:auto}
main[data-product-id="school-flow-quote"] .scrollable-element[data-v-ec4abb00]{transition:opacity .2s ease}
"""


def build_css(locale: str) -> None:
    source = (PAGES / f"school-flow-personal-details-{locale}.css").read_text()
    scoped = source.replace(
        'main[data-product-id="school-flow-personal-details"]', 'main[data-product-id="school-flow-quote"]'
    ).replace("product=school-flow-personal-details;", "product=school-flow-quote;")
    (PAGES / f"school-flow-quote-{locale}.css").write_text(scoped.rstrip("\n") + "\n" + GPAY_CSS)


def main() -> None:
    for locale in ("en", "ar"):
        (FLOWS / f"{locale}-quote.html").write_text(build(locale))
        build_css(locale)
        print("built", locale)


if __name__ == "__main__":
    main()
