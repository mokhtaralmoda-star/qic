#!/usr/bin/env python3
"""Install the observed QIC motor insured-info company branch locally.

This installer reads only sanitized public captures and text-only public CSS/rule
artifacts already checked into this repository. It never executes source JS,
opens a browser, reads storage/session state, or accepts a personal value.
"""
from __future__ import annotations

import base64
import hashlib
import json
import mimetypes
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen

from bs4 import BeautifulSoup, Comment

ROOT = Path(__file__).resolve().parents[4]
SOURCE_ROOT = ROOT / "reference" / "car-observed"
PUBLIC_ASSETS = ROOT / "reference" / "motor-public" / "assets"
HTML_ROOT = ROOT / "client" / "src" / "lib" / "original-flows" / "car"
CSS_ROOT = ROOT / "client" / "public" / "qic-pages"
OUTPUT_ROOT = Path(__file__).resolve().parent
MANIFEST_PATH = OUTPUT_ROOT / "manifest.json"
NOTES_PATH = OUTPUT_ROOT / "notes.md"

VIN_IMAGE_URL = (
    "https://static.qic.online/apps/motor-qatar-car/b8c06208/istimara/vin.png"
)

# These are existing checked-in public assets. No new asset file is written by
# this bounded installer; the captured VIN picture is inlined as a data URI.
LOCAL_FONT_URLS = {
    "PPNeueMontreal-Regular.woff2": "/qic-assets/font-regular.woff2",
    "PPNeueMontreal-Medium.woff2": "/qic-assets/font-medium.woff2",
    "PPNeueMontreal-SemiBold.woff2": "/qic-assets/font-semibold.woff2",
    "PPNeueMontrealArabic-Regular.woff2": "/qic-assets/font-arabic-regular.woff2",
    "PPNeueMontrealArabic-Medium.woff2": "/qic-assets/font-arabic-medium.woff2",
    "PPNeueMontrealArabic-SemiBold.woff2": "/qic-assets/font-arabic-semibold.woff2",
    "SFMono-Semibold.woff2": "/qic-assets/font-sfmono-semibold.woff2",
    "SFMono-Medium.woff2": "/qic-product-assets/f66f77e896b481a96eb9.woff2",
    "NotoSansMono-Regular.ttf": "/qic-product-assets/0bc9c9e9b8b712dfb94a.ttf",
    "NotoSansMono-Medium.ttf": "/qic-product-assets/b4d1dcf469bc49feee04.ttf",
    "NotoSansMono-SemiBold.ttf": "/qic-product-assets/d4fd3d07069ac4691927.ttf",
}

HTTP_HEADERS = {
    "User-Agent": "qic-observed-company-installer/1.0 (anonymous static asset fetch)"
}


def source_sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def fetch_data_uri(url: str) -> tuple[str, str]:
    """Fetch one explicitly referenced public image as an inline local asset."""
    request = Request(url, headers=HTTP_HEADERS)
    with urlopen(request, timeout=35) as response:
        content = response.read()
        content_type = response.headers.get_content_type() or "image/png"
    digest = hashlib.sha256(content).hexdigest()
    encoded = base64.b64encode(content).decode("ascii")
    return f"data:{content_type};base64,{encoded}", digest


def rewrite_css(text: str) -> tuple[str, list[str]]:
    unresolved: list[str] = []
    for filename, local in LOCAL_FONT_URLS.items():
        text = re.sub(
            rf"https://[^\"')]+/{re.escape(filename)}",
            local,
            text,
        )
    for match in re.finditer(r"url\(\s*([\"']?)(https?://[^)\"']+)\1\s*\)", text):
        url = match.group(2)
        if url not in unresolved and not any(
            url.endswith(filename) for filename in LOCAL_FONT_URLS
        ):
            unresolved.append(url)
    return text, unresolved


def css_for_locale(locale: str, source_html: BeautifulSoup) -> tuple[str, list[dict[str, str]]]:
    links = [
        link.get("href", "")
        for link in source_html.select('link[rel="stylesheet"][href]')
    ]
    blocks: list[str] = []
    assets: list[dict[str, str]] = []
    unresolved: list[str] = []
    for href in dict.fromkeys(links):
        filename = Path(href.split("?", 1)[0]).name
        source = PUBLIC_ASSETS / filename
        if not source.is_file():
            raise FileNotFoundError(f"missing checked-in public CSS: {source}")
        css, remaining = rewrite_css(source.read_text(encoding="utf-8"))
        unresolved.extend(remaining)
        digest = source_sha256(source)
        blocks.append(f"/* source-url: {href}; source-sha256: {digest} */\n{css}")
        assets.append(
            {
                "sourceUrl": href,
                "sourcePath": str(source.relative_to(ROOT)),
                "sourceSha256": digest,
                "localCssBundle": f"/qic-pages/car-observed-insured-company-{locale}.css",
            }
        )
    if unresolved:
        assets.append({"unresolvedCssAssetUrls": "|".join(dict.fromkeys(unresolved))})
    return "\n".join(blocks).rstrip() + "\n", assets


def remove_unsafe_nodes(main: BeautifulSoup) -> None:
    for node in list(main.select("script, iframe, object, embed, noscript, link, meta, style")):
        node.decompose()
    for comment in list(main.find_all(string=lambda value: isinstance(value, Comment))):
        comment.extract()


def install_popup(main: BeautifulSoup, locale: str, image_data_uri: str | None) -> dict[str, str | bool]:
    popup_source = SOURCE_ROOT / f"{locale}-insured-vin-help.html"
    if not popup_source.is_file():
        button = main.select_one(".question-button")
        if button is not None:
            button["data-missing-runtime"] = "insured-vin-help-fragment"
        return {
            "available": False,
            "sourcePath": str(popup_source.relative_to(ROOT)),
            "provenance": "missing-sanitized-fragment",
        }

    popup_soup = BeautifulSoup(popup_source.read_text(encoding="utf-8"), "html5lib")
    popup = popup_soup.select_one('.ds-modal[data-test="ModalQC"]')
    if popup is None:
        raise RuntimeError(f"missing ModalQC in {popup_source}")
    popup["data-local-modal"] = "insured-vin-help"
    popup["data-local-modal-provenance"] = (
        "observed" if locale == "en" else "public-translation"
    )
    popup["hidden"] = ""
    popup["aria-hidden"] = "true"
    backdrop = popup.select_one(".ds-modal__backdrop")
    if backdrop is not None:
        backdrop["data-local-modal-close"] = "insured-vin-help"
    close = popup.select_one('[data-test="ModalQC-close"]')
    if close is not None:
        close["data-local-modal-close"] = "insured-vin-help"
        close["type"] = "button"
    image = popup.select_one("img.istimara-popup__img")
    if image is not None:
        if image_data_uri:
            image["src"] = image_data_uri
        image["loading"] = "eager"
        image["draggable"] = "false"
    # Preserve the exact source wrapper while removing document-level tags.
    main.append(popup.extract())
    return {
        "available": True,
        "sourcePath": str(popup_source.relative_to(ROOT)),
        "provenance": "observed" if locale == "en" else "public-translation",
        "sourceUrl": VIN_IMAGE_URL,
    }


def install_html(locale: str, image_data_uri: str | None) -> tuple[str, dict[str, object]]:
    source_path = SOURCE_ROOT / f"{locale}-insured-company.html"
    source_soup = BeautifulSoup(source_path.read_text(encoding="utf-8"), "html5lib")
    body = source_soup.body
    if body is None:
        raise RuntimeError(f"missing body in {source_path}")

    main = source_soup.new_tag("main")
    main["class"] = "rtl" if locale == "ar" else ""
    main["data-original-flow-product"] = "car"
    main["data-original-flow-step"] = "insured-info"
    main["data-product-id"] = "car-flow-insured-info"
    main["data-source-provenance"] = "observed"
    main["data-source-branch"] = "company"
    main["dir"] = "rtl" if locale == "ar" else "ltr"
    main["lang"] = locale
    for child in list(body.contents):
        main.append(child.extract())
    remove_unsafe_nodes(main)

    for form in list(main.select("form")):
        form.name = "div"
        for attr in ("action", "method", "enctype", "onsubmit", "target"):
            form.attrs.pop(attr, None)
        form["data-local-demo-form"] = ""
        form["data-original-flow-form"] = ""
        form["data-source-form-name"] = "insured-info"

    # Source DOM order is retained. Only the local preview boundary and safe
    # navigation hooks are added; no source application code is imported.
    header_back = main.select_one(".flow-widget__header-return")
    if header_back is not None:
        header_back["data-original-flow-back"] = (
            f"/{locale}/car-insurance/flow/plate-number"
        )
    logo = main.select_one('[data-test="logo-link"]')
    if logo is not None:
        logo["href"] = f"/{locale}/car-insurance"
        logo["data-original-flow-logo"] = ""
        logo.attrs.pop("target", None)
        logo.attrs.pop("rel", None)

    # Keep civilId disabled exactly as observed. Ordinary company/email/VIN
    # controls remain editable in the local DOM and contain no value attribute.
    civil = main.select_one('[data-test="insured-info-userid"]')
    if civil is not None:
        civil["disabled"] = ""
        civil["aria-disabled"] = "true"
    field_specs = {
        "[data-test=\"insured-info-company-form\"]": "companyName",
        "[data-test=\"InputEmailQC-input\"]": "email",
        "[data-test=\"vin-input\"]": "vin",
    }
    for selector, local_field in field_specs.items():
        field = main.select_one(selector)
        if field is not None:
            field.attrs.pop("disabled", None)
            field.attrs.pop("aria-disabled", None)
            field.attrs.pop("value", None)
            field["data-local-field"] = local_field
    for control in main.select("input, textarea, select"):
        control.attrs.pop("value", None)
    for button in main.select("button"):
        button["type"] = "button"
    continue_button = main.select_one(".flow-card__controls button")
    if continue_button is None:
        continue_button = next(
            (
                button
                for button in main.select("button")
                if button.get_text(" ", strip=True) in {"Continue", "متابعة"}
            ),
            None,
        )
    if continue_button is None:
        raise RuntimeError(f"missing observed Continue button in {source_path}")
    continue_button["type"] = "button"
    continue_button["data-test"] = "insured-info-continue"
    continue_button["data-local-action"] = "observed-insured-preview-next"
    continue_button.attrs.pop("data-original-flow-next", None)

    question = main.select_one(".question-button")
    if question is not None:
        question["data-local-modal-open"] = "insured-vin-help"
        question["role"] = "button"
        question["tabindex"] = "0"
        question["aria-label"] = "VIN help" if locale == "en" else "مساعدة رقم القاعدة"

    popup_meta = install_popup(main, locale, image_data_uri)
    # A final scrub protects the invariant if a future sanitized capture adds a
    # value-bearing attribute. It does not read or log any field value.
    for control in main.select("input, textarea, select"):
        control.attrs.pop("value", None)
        if control.get("name") in {"companyName", "email", "vin", "civilId"}:
            control["value"] = ""
            control.attrs.pop("value", None)

    output = str(main).strip() + "\n"
    target = HTML_ROOT / f"observed-{locale}-insured-company.html"
    target.write_text(output, encoding="utf-8")
    return output, {
        "sourcePath": str(source_path.relative_to(ROOT)),
        "sourceSha256": source_sha256(source_path),
        "outputPath": str(target.relative_to(ROOT)),
        "outputSha256": hashlib.sha256(output.encode()).hexdigest(),
        "popup": popup_meta,
        "inputValuesRemoved": True,
        "civilIdDisabled": True,
        "formActionsRemoved": True,
        "scriptsAndIframesRemoved": True,
    }


def main() -> int:
    OUTPUT_ROOT.mkdir(parents=True, exist_ok=True)
    HTML_ROOT.mkdir(parents=True, exist_ok=True)
    CSS_ROOT.mkdir(parents=True, exist_ok=True)

    image_data_uri: str | None = None
    image_sha256: str | None = None
    image_fetch_error: str | None = None
    try:
        image_data_uri, image_sha256 = fetch_data_uri(VIN_IMAGE_URL)
    except Exception as exc:  # keep the capture installable if the static asset is unavailable
        image_fetch_error = str(exc)

    locales: dict[str, dict[str, object]] = {}
    css_assets: dict[str, list[dict[str, str]]] = {}
    for locale in ("ar", "en"):
        source_soup = BeautifulSoup(
            (SOURCE_ROOT / f"{locale}-insured-company.html").read_text(encoding="utf-8"),
            "html5lib",
        )
        css, assets = css_for_locale(locale, source_soup)
        css_target = CSS_ROOT / f"car-observed-insured-company-{locale}.css"
        css_target.write_text(css, encoding="utf-8")
        _, html_meta = install_html(locale, image_data_uri)
        html_meta["cssPath"] = str(css_target.relative_to(ROOT))
        html_meta["cssSha256"] = hashlib.sha256(css.encode()).hexdigest()
        locales[locale] = html_meta
        css_assets[locale] = assets

    manifest = {
        "artifact": "bounded-observed-insured-company-branch",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "product": "car",
        "route": "car-insurance/flow/insured-info",
        "branch": "company",
        "provenance": "observed",
        "sourceCapture": {
            "ar": "reference/car-observed/ar-insured-company.html",
            "en": "reference/car-observed/en-insured-company.html",
        },
        "sourceRules": {
            "pageBundle": "reference/motor-public/assets/InsuredInfoPage-DWsxVlVn.js",
            "emailHelper": "reference/motor-public/assets/EmailInput.vue_vue_type_script_setup_true_lang-DYZ3K0Kb.js",
            "emailRegex": "reference/offline-motor/assets/utils-BLku6MTl.js",
            "validationMessages": {
                "ar": "reference/recovery-v2/common/motor-messages-ar.json",
                "en": "reference/recovery-v2/common/motor-messages-en.json",
            },
            "vinMask": "reference/source-flows/car/assets/vinMaskConfig-CeF896ZW.js",
        },
        "outputs": locales,
        "cssAssets": css_assets,
        "vinHelpAsset": {
            "sourceUrl": VIN_IMAGE_URL,
            "localization": "inline-data-uri",
            "sha256": image_sha256,
            "fetchError": image_fetch_error,
        },
        "runtime": {
            "export": "installObservedCarInsuredCompanyControls",
            "contextFields": ["locale", "route", "navigate", "onNotice"],
            "nextRoute": "car-insurance/flow/policy-date",
            "nextAction": "observed-insured-preview-next",
            "network": False,
            "storage": False,
            "sourceJsExecution": False,
            "priceOrOfferLogic": False,
            "missingRuntime": [
                "Arabic VIN-help copy is public-translation-derived, not a live popup capture."
            ],
        },
    }
    MANIFEST_PATH.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    notes = f"""# Observed insured-info company branch\n\nThis bounded artifact installs the sanitized, genuinely observed company branch at `car-insurance/flow/insured-info` for Arabic and English. It preserves the captured QIC DOM order and source CSS bundles, while adding only local preview provenance and controls. The progress widths remain the observed `81%` light / `72%` green snapshot.\n\n## Fields and source rules\n\n- `civilId` remains disabled and blank; the observed company label is Company ID / رقم بطاقة الشركة.\n- `companyName` is editable, required, and source-limited to 60 characters.\n- Email is editable and required; its validator uses the public source regex `^[^\\s@]+@[^\\s@][^\\s.@]*\\.[^\\s@]{{2,}}$` and source messages `Fill in the field` / `Invalid format` or `املأ الحقل` / `حقل غير صحيح`.\n- VIN is editable only in the observed `isVinSkipped` branch, uses the source 17-character uppercase-alphanumeric mask, requires a letter and digit, and rejects I/O/Q. Source messages are used for length, format, and inappropriate-letter errors.\n\n## Local-only boundary\n\n`observed-insured-preview-next` is a `type=button` action. The adapter prevents form submission, validates only the ordinary editable fields, calls `context.onNotice` on invalid input or local-only completion, and navigates to `/{locale}/car-insurance/flow/policy-date` only when that route is already registered by the parent runtime. It never fetches, stores, sends, prices, selects an offer, or creates a policy. Cleanup removes listeners and clears custom validity without persisting values.\n\nThe VIN question control cooperates with the existing `data-local-modal-open` / `data-local-modal-close` handler. Both localized ModalQC wrappers use the exact source close button, backdrop, scoped class names, and the explicitly referenced public `vin.png` asset inlined into the checked-in HTML. English helper provenance is observed; Arabic helper copy is explicitly derived from the public `motor-messages-ar.json` translation keys and is not claimed as a live Arabic popup observation.\n\n## Parent integration\n\nDo not register routes here. The parent should merge the generated `manifest.json` into its registry as the default observed company branch and retain its existing personal public-template capture as the explicit `personal` variant.\n"""
    NOTES_PATH.write_text(notes, encoding="utf-8")
    print(json.dumps({"manifest": str(MANIFEST_PATH), "locales": sorted(locales)}, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
