#!/usr/bin/env python3
"""Compile sanitized QIC car plan/modal captures into local, non-submitting templates.

The source captures are already sanitized. This importer only asks the existing
collector to fetch CSS/image URLs explicitly present in those captures, then
rewrites the captured DOM into the local flow-template shape. It never loads
source JavaScript or submits a form.
"""
from __future__ import annotations

import json
import shutil
import sys
import tempfile
from pathlib import Path
from typing import Iterable

from bs4 import BeautifulSoup, Comment

ROOT = Path(__file__).resolve().parents[4]
CAPTURE_ROOT = ROOT / "reference" / "car-observed"
HTML_OUT = ROOT / "client" / "src" / "lib" / "original-flows" / "car"
CSS_OUT = ROOT / "client" / "public" / "qic-pages"
ASSET_OUT = ROOT / "client" / "public" / "qic-product-assets"
COMPLETION_OUT = ROOT / "reference" / "completion-v3" / "car" / "observed-plans"
SOURCE_URL_BASE = "https://qic.online/{locale}/car-insurance/flow/plans"

LOCALES = ("ar", "en")
MODALS = (
    ("tpl-not-covered", "tpl-not-covered-popup"),
    ("installments", "installment-details-popup"),
    ("car-value", "car-value-popup"),
)


def source_url(locale: str) -> str:
    return SOURCE_URL_BASE.format(locale=locale)


def strip_comments(root: BeautifulSoup) -> None:
    for node in list(root.find_all(string=lambda value: isinstance(value, Comment))):
        node.extract()


def rewrite_asset_attributes(root: BeautifulSoup, mapping: dict[str, str]) -> None:
    for element in root.find_all(True):
        for attr in ("src", "poster"):
            value = element.get(attr)
            if value in mapping:
                element[attr] = mapping[value]
        srcset = element.get("srcset")
        if srcset and not srcset.startswith("data:"):
            rewritten = []
            for item in srcset.split(","):
                tokens = item.strip().split()
                if not tokens:
                    continue
                tokens[0] = mapping.get(tokens[0], tokens[0])
                rewritten.append(" ".join(tokens))
            element["srcset"] = ", ".join(rewritten)


def set_local_action(element, action: str) -> None:
    element["data-local-action"] = action
    element["type"] = "button"


def mark_plan_scope(main: BeautifulSoup, locale: str) -> None:
    # Keep only the source-rendered plan UI. The recaptcha badge is an inert
    # source artifact and is not part of the product screen in this local build.
    for element in list(main.select(".grecaptcha-badge, [data-test='recaptcha-badge']")):
        element.decompose()

    return_icon = main.select_one(".flow-widget__header-return")
    if return_icon:
        return_icon["data-original-flow-back"] = (
            f"/{locale}/car-insurance/flow/more-details"
        )

    for button in main.select(
        "[data-test='plan-card-select'], [data-test='compare-plans-select']"
    ):
        set_local_action(button, "runtime-plan-selection")

    trigger_names = {
        "plans-tpl-not-covered": "tpl-not-covered",
        "plans-installments-details": "installments",
        "plans-car-value": "car-value",
    }
    for test_name, modal_name in trigger_names.items():
        for button in main.select(f"[data-test='{test_name}']"):
            button["data-local-modal-open"] = modal_name
            button["type"] = "button"

    for toggle in main.select("[data-test='plans-installments-toggle']"):
        toggle["data-local-toggle"] = "installments"
    for toggle_input in main.select(
        "[data-test='plans-installments-toggle-input']"
    ):
        toggle_input["data-local-toggle-input"] = "installments"
        toggle_input["type"] = "checkbox"

    # All captured quote/coins values are intentionally em dashes. Keep a
    # machine-readable omission marker on every rendered value-bearing node.
    for element in main.select(
        "[data-test='plan-card-coins'], .plan-card__price-value, "
        ".plan-card__price-prefix, .core-plans__installments-price, "
        ".compare-plans__plan-price, [data-local-runtime-value='omitted']"
    ):
        element["data-local-runtime-value"] = "omitted"


def mark_modal_scope(root, modal_name: str) -> None:
    root["data-local-modal"] = modal_name
    root["hidden"] = ""
    root["aria-hidden"] = "true"
    root["role"] = "dialog"

    for button in root.select("button"):
        button["type"] = "button"

    for close in root.select(
        "[data-test$='popup-close'], [data-test='installment-details-button']"
    ):
        close["data-local-modal-close"] = modal_name

    if modal_name == "tpl-not-covered":
        for choose in root.select(
            "[data-test='tpl-not-covered-select-od'], "
            "[data-test='tpl-not-covered-select-tpl']"
        ):
            set_local_action(choose, "runtime-plan-selection")
    elif modal_name == "car-value":
        form = root.select_one("form")
        if form:
            replacement = root.new_tag("div")
            replacement.attrs = dict(form.attrs)
            replacement["data-local-demo-form"] = ""
            replacement["data-local-car-value-form"] = "true"
            for child in list(form.contents):
                replacement.append(child.extract())
            form.replace_with(replacement)
        for input_element in root.select("input"):
            input_element.attrs.pop("name", None)
            input_element.attrs.pop("value", None)
            input_element["data-local-input"] = "car-value"
        save = root.select_one("[data-test='car-value-save']")
        if save:
            set_local_action(save, "runtime-car-value-save")
        cancel = next(
            (
                button
                for button in root.select("button")
                if button.get("data-test") is None
                and button.get_text(" ", strip=True)
            ),
            None,
        )
        if cancel:
            cancel["data-local-modal-close"] = modal_name
        contact = root.select_one("[data-test='car-value-link']")
        if contact:
            contact["href"] = "#"
            contact["data-local-action"] = "runtime-car-value-contact"
            contact["role"] = "button"
    elif modal_name == "installments":
        for element in root.select(
            "[data-test='installment-details-today'], "
            "[data-test='installment-details-monthly'], "
            "[data-test='installment-details-total']"
        ):
            element["data-local-runtime-value"] = "omitted"
        # Public literal car.selectplan.popup.installments.payments<space>,
        # not a customer quote amount: one payment today plus 11 monthly.
        note = root.select_one(".installment-details__note")
        if note:
            static_count = {"— دفعة": "11 دفعة", "— payments": "11 payments"}
            note.string = static_count.get(note.get_text(" ", strip=True), note.get_text(" ", strip=True))
            note.attrs.pop("data-local-runtime-value", None)

    # Modal backdrops are local close controls, not source event bindings.
    backdrop = root.select_one(".ds-modal__backdrop")
    if backdrop:
        backdrop["data-local-modal-close"] = modal_name


def capture_body(path: Path) -> BeautifulSoup:
    parsed = BeautifulSoup(path.read_text(), "html5lib")
    body = parsed.body
    if body is None:
        raise RuntimeError(f"capture has no body: {path}")
    return body


def append_body_children(target: BeautifulSoup, body) -> None:
    for child in list(body.contents):
        if isinstance(child, Comment):
            continue
        target.append(child.extract())


def collect_with_existing_collector(temp_root: Path):
    # Import the user-provided collector and redirect only its staging roots.
    sys.path.insert(0, str(ROOT / "reference"))
    import collect_product  # type: ignore

    temp_public = temp_root / "public"
    temp_assets = temp_public / "qic-product-assets"
    temp_css = temp_public / "qic-pages"
    temp_source = temp_root / "products"
    temp_html = temp_root / "html"
    for directory in (temp_public, temp_assets, temp_css, temp_source, temp_html):
        directory.mkdir(parents=True, exist_ok=True)
    collect_product.PUBLIC = temp_public
    collect_product.ASSETS = temp_assets
    collect_product.CSS_ROOT = temp_css
    collect_product.SOURCE_ROOT = temp_source
    collect_product.HTML_ROOT = temp_html

    metadata = {}
    for locale in LOCALES:
        plans_path = CAPTURE_ROOT / f"{locale}-plans.html"
        plan_id = f"car-observed-plans-{locale}"
        metadata[(locale, "plans")] = collect_product.collect(
            plan_id,
            "car-insurance/flow/plans",
            locale,
            main_selector="body",
            source_path=str(plans_path),
            source_url=source_url(locale),
        )
        for stem, _ in MODALS:
            modal_path = CAPTURE_ROOT / f"{locale}-{stem}.html"
            modal_id = f"car-observed-{stem}-{locale}"
            metadata[(locale, stem)] = collect_product.collect(
                modal_id,
                "car-insurance/flow/plans",
                locale,
                main_selector="body",
                source_path=str(modal_path),
                source_url=source_url(locale),
            )
    return collect_product, metadata, temp_assets, temp_css


def collect_mapping(metadata: dict) -> dict[str, str]:
    mapping: dict[str, str] = {}
    for entry in metadata.values():
        mapping.update(entry.get("assets", {}))
    return mapping


def build_template(locale: str, mapping: dict[str, str]) -> str:
    plan = BeautifulSoup((CAPTURE_ROOT / f"{locale}-plans.html").read_text(), "html5lib")
    body = plan.body
    if body is None:
        raise RuntimeError(f"no plan body for {locale}")
    main = BeautifulSoup("<main></main>", "html.parser")
    main_root = main.main
    assert main_root is not None
    main_root.attrs = {
        "class": "rtl" if locale == "ar" else "",
        "data-original-flow-product": "car",
        "data-product-id": "car-flow-plans",
        "data-source-provenance": "observed",
        "data-original-flow-step": "plans",
        "dir": "rtl" if locale == "ar" else "ltr",
        "lang": locale,
    }
    append_body_children(main_root, body)
    strip_comments(main)
    mark_plan_scope(main, locale)
    rewrite_asset_attributes(main, mapping)

    for modal_name, test_name in MODALS:
        modal_capture = BeautifulSoup(
            (CAPTURE_ROOT / f"{locale}-{modal_name}.html").read_text(),
            "html5lib",
        )
        modal_root = modal_capture.select_one(f"[data-test='{test_name}']")
        if modal_root is None:
            raise RuntimeError(f"missing {test_name} in {locale} capture")
        modal_copy = BeautifulSoup(str(modal_root), "html.parser").find()
        if modal_copy is None:
            raise RuntimeError(f"unable to clone {test_name} in {locale}")
        mark_modal_scope(modal_copy, modal_name)
        rewrite_asset_attributes(modal_copy, mapping)
        main_root.append(modal_copy)

    # BeautifulSoup emits a single main root. Do not emit body/head wrappers;
    # the local flow loader owns the document shell and CSS href.
    return str(main_root).strip() + "\n"


def copy_assets(temp_assets: Path) -> list[str]:
    ASSET_OUT.mkdir(parents=True, exist_ok=True)
    copied = []
    for source in sorted(temp_assets.iterdir()):
        if not source.is_file():
            continue
        destination = ASSET_OUT / source.name
        if not destination.exists():
            shutil.copyfile(source, destination)
        copied.append(f"/qic-product-assets/{source.name}")
    return copied


def main() -> None:
    HTML_OUT.mkdir(parents=True, exist_ok=True)
    CSS_OUT.mkdir(parents=True, exist_ok=True)
    COMPLETION_OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="qic-observed-plans-") as temporary:
        temp_root = Path(temporary)
        collector, metadata, temp_assets, temp_css = collect_with_existing_collector(temp_root)
        mapping = collect_mapping(metadata)
        copied_assets = copy_assets(temp_assets)
        css_hrefs = {}
        for locale in LOCALES:
            css_source = temp_css / f"car-observed-plans-{locale}-{locale}.css"
            # The collector names the locale once: <page-id>-<locale>.css.
            if not css_source.exists():
                css_source = temp_css / f"car-observed-plans-{locale}.css"
            if not css_source.exists():
                raise RuntimeError(f"collector did not emit plans CSS for {locale}")
            css_destination = CSS_OUT / f"car-observed-plans-{locale}.css"
            shutil.copyfile(css_source, css_destination)
            css_hrefs[locale] = f"/qic-pages/{css_destination.name}"
            html = build_template(locale, mapping)
            html_path = HTML_OUT / f"observed-{locale}-plans.html"
            html_path.write_text(html)

        source_css = {
            locale: [
                link.get("href").rsplit("/", 1)[-1]
                for link in BeautifulSoup(
                    (CAPTURE_ROOT / f"{locale}-plans.html").read_text(), "html.parser"
                ).select("link[rel='stylesheet'][href]")
            ]
            for locale in LOCALES
        }
        manifest = {
            "generatedBy": "reference/completion-v3/car/observed-plans/import_observed_plans.py",
            "sourceCaptureRoot": "reference/car-observed",
            "sourceUrls": {locale: source_url(locale) for locale in LOCALES},
            "templates": {
                locale: {
                    "htmlKey": f"car/observed-{locale}-plans.html",
                    "path": f"client/src/lib/original-flows/car/observed-{locale}-plans.html",
                    "styleHref": css_hrefs[locale],
                    "sourceCssFiles": source_css[locale],
                    "main": {
                        "product": "car",
                        "productId": "car-flow-plans",
                        "provenance": "observed",
                        "lang": locale,
                        "dir": "rtl" if locale == "ar" else "ltr",
                    },
                    "modalMapping": {
                        "plans-tpl-not-covered": "tpl-not-covered",
                        "plans-installments-details": "installments",
                        "plans-car-value": "car-value",
                    },
                }
                for locale in LOCALES
            },
            "nativeModals": [
                {
                    "localName": stem,
                    "sourceTest": test_name,
                    "captureFiles": [
                        f"reference/car-observed/{locale}-{stem}.html" for locale in LOCALES
                    ],
                }
                for stem, test_name in MODALS
            ],
            "assetsCopied": copied_assets,
            "collectorFailures": {
                f"{locale}-{stem}": entry.get("failures", [])
                for (locale, stem), entry in metadata.items()
                if entry.get("failures")
            },
            "sanitizedConstraints": {
                "noBrowserStateRead": True,
                "quoteAmountsRemoved": True,
                "personalValuesRemoved": True,
                "runtimeValuesRemainEmDash": True,
                "sourceJavaScriptLoaded": False,
                "formsSubmit": False,
            },
            "runtimeDependencies": {
                "pricing": "parent-owned on-demand source QuoteService POST /quotes + v3 transport and vehicle-dependent tariff model",
                "vehicleAttributes": "verified source runtime vehicle attribute/catalog state for make, model, year, and related inputs",
                "status": "not implemented here; no source quote/API request, session reuse, or finite-sample tariff inference",
            },
        }
        (COMPLETION_OUT / "manifest.json").write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2) + "\n"
        )


if __name__ == "__main__":
    main()
