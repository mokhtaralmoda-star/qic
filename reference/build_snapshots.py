#!/usr/bin/env python3
"""Build faithful, inert QIC homepage DOM snapshots from rendered captures.

The input documents are complete browser captures.  This script intentionally
extracts only the rendered #__nuxt tree, removes runtime/telemetry artifacts,
normalizes navigation and carousel affordances for the clone, and derives the
footer action map from the captured footer headings and link groups.
"""
from __future__ import annotations

import argparse
import json
import re
from collections import OrderedDict
from pathlib import Path
from typing import Iterable
from urllib.parse import urlsplit

from bs4 import BeautifulSoup, Comment, Tag

ORIGIN = "https://qic.online"
ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUTPUT_DIR = ROOT / "client" / "src" / "lib" / "reference"
DEFAULT_ACTIONS = DEFAULT_OUTPUT_DIR / "snapshot-actions.json"

BANNED_TAGS = {
    "script",
    "style",
    "iframe",
    "form",
    "input",
    "textarea",
    "select",
    "option",
    "datalist",
    "output",
    "noscript",
    "object",
    "embed",
    "meta",
    "link",
    "base",
    "title",
    "head",
}

# These are runtime classes/ids, rather than QIC's visual classes.  The
# captured pages currently carry data-manus_* on many interactive elements;
# those attributes are stripped below without touching the QIC data-v scope
# attributes or any visual classes.
MANUS_NODE_RE = re.compile(r"(?:^|[-_])manus(?:$|[-_])", re.I)
SOURCE_MAP_RE = re.compile(r"sourceMappingURL|sourceURL", re.I)

LOCALE = {
    "en": {
        "path": "/en",
        "burger_label": "Open menu",
        "previous": "Previous slide",
        "next": "Next slide",
        "slide": "Go to slide {number}",
        "footer_claims": "Claims",
        "footer_support": "Support",
        "claims_labels": {"claims"},
        "login_labels": {"login", "log in"},
        "renew_labels": {"renew policy", "renew insurance", "insurance renewal"},
        "callback_labels": {"call me back"},
        "support_labels": {"general questions"},
        "health_labels": {"mandatory health insurance"},
        "reads_labels": {"open qic reads"},
    },
    "ar": {
        "path": "/ar",
        "burger_label": "فتح القائمة",
        "previous": "الشريحة السابقة",
        "next": "الشريحة التالية",
        "slide": "الانتقال إلى الشريحة {number}",
        "footer_claims": "المطالبات",
        "footer_support": "الدعم الفني",
        "claims_labels": {"المطالبات"},
        "login_labels": {"تسجيل الدخول", "دخول"},
        "renew_labels": {"تجديد التأمين", "تجديد التأمينات", "تجديد الوثيقة"},
        "callback_labels": {"معاودة الاتصال"},
        "support_labels": {"استفسارات عامة"},
        "health_labels": {"التأمين الصحي الإلزامي"},
        "reads_labels": {"اطّلع على مدونة qic reads", "اطلع على مدونة qic reads"},
    },
}


def text_label(tag: Tag) -> str:
    """Return compact visible text suitable for label matching/JSON."""
    return " ".join(tag.get_text(" ", strip=True).split())


def folded(text: str) -> str:
    return " ".join(text.casefold().split())


def classes(tag: Tag) -> set[str]:
    value = tag.get("class", [])
    if isinstance(value, str):
        return set(value.split())
    return set(value)


def style_chunks(style: str) -> list[str]:
    # Inline styles in these captures do not contain semicolons inside values.
    return [chunk.strip() for chunk in style.split(";") if chunk.strip()]


def rewrite_style(tag: Tag, *, drop: Iterable[str] = (), append: Iterable[str] = ()) -> None:
    """Drop named inline declarations while preserving all remaining CSS vars."""
    drop_lower = {item.casefold() for item in drop}
    kept: list[str] = []
    for chunk in style_chunks(tag.get("style", "")):
        if ":" not in chunk:
            kept.append(chunk)
            continue
        key = chunk.split(":", 1)[0].strip().casefold()
        if key not in drop_lower:
            kept.append(chunk)
    kept.extend(append)
    if kept:
        tag["style"] = "; ".join(kept) + ";"
    elif tag.has_attr("style"):
        del tag["style"]


def is_http_external(url: str) -> bool:
    parts = urlsplit(url)
    return parts.scheme in {"http", "https"} and bool(parts.netloc)


def is_qic_origin(url: str) -> bool:
    parts = urlsplit(url)
    return parts.netloc.casefold().split(":", 1)[0] in {"qic.online", "www.qic.online"}


def normalize_links(root: Tag, locale: str) -> None:
    """Make QIC relative routes explicit and mark non-QIC HTTP links external."""
    for anchor in root.select("a[href]"):
        href = str(anchor.get("href", "")).strip()
        if not href:
            continue
        if href.casefold().startswith("javascript:"):
            # No source JavaScript is allowed to survive in an inert snapshot.
            del anchor["href"]
            continue
        # Preserve fragment-only skip links and non-HTTP schemes (tel:, mailto:).
        if href.startswith("/") and not href.startswith("//"):
            anchor["href"] = ORIGIN + href
            href = anchor["href"]
        if is_http_external(href) and not is_qic_origin(href):
            anchor["target"] = "_blank"
            anchor["rel"] = ["noopener", "noreferrer"]

    logo = root.select_one('[data-test="logo-header"], .navbar__logo')
    if logo is not None:
        logo["href"] = LOCALE[locale]["path"]


def remove_runtime_artifacts(root: Tag) -> None:
    """Remove non-visual runtime nodes, comments, telemetry attrs, and handlers."""
    for tag in list(root.find_all(True)):
        if tag.name.casefold() in BANNED_TAGS:
            tag.decompose()
            continue
        node_identity = " ".join(
            [str(tag.get("id", "")), *[str(item) for item in tag.get("class", [])]]
        )
        # Remove a genuine tool overlay node, but do not remove normal QIC
        # elements merely because they have data-manus_* click instrumentation.
        if MANUS_NODE_RE.search(node_identity) and (
            "overlay" in node_identity.casefold()
            or "manus" in node_identity.casefold()
        ):
            tag.decompose()
            continue
        for key in list(tag.attrs):
            key_lower = key.casefold()
            if key_lower.startswith("on") or key_lower.startswith("data-manus"):
                del tag.attrs[key]

    for node in list(root.find_all(string=True)):
        if isinstance(node, Comment) or SOURCE_MAP_RE.search(str(node)):
            node.extract()


def remove_classes(tag: Tag, names: set[str]) -> None:
    current = tag.get("class")
    if not current:
        return
    kept = [item for item in current if item not in names]
    if kept:
        tag["class"] = kept
    else:
        del tag["class"]


def normalize_swipers(root: Tag) -> None:
    """Freeze captured swiper state without inventing a layout."""
    transient_slide_classes = {
        "swiper-slide-active",
        "swiper-slide-prev",
        "swiper-slide-next",
    }

    # Each swiper wrapper is independent.  Sort only indexed slides in that
    # wrapper; unindexed horizontal product/blog children retain their source
    # order exactly.  Duplicate indexed clones are discarded by index.
    for wrapper in root.select(".swiper-wrapper"):
        children = list(wrapper.find_all(recursive=False))
        indexed: list[tuple[int, Tag]] = []
        seen: set[int] = set()
        duplicate_ids: set[int] = set()
        for child in children:
            if not isinstance(child, Tag) or "swiper-slide" not in classes(child):
                continue
            raw_index = child.get("data-swiper-slide-index")
            if raw_index is None:
                continue
            try:
                index = int(str(raw_index))
            except ValueError:
                continue
            if index in seen:
                duplicate_ids.add(id(child))
            else:
                seen.add(index)
                indexed.append((index, child))

        if indexed:
            ordered_indexed = [tag for _, tag in sorted(indexed, key=lambda pair: pair[0])]
            ordered: list[Tag] = []
            next_index = iter(ordered_indexed)
            for child in children:
                if id(child) in duplicate_ids:
                    child.decompose()
                elif id(child) in {id(tag) for _, tag in indexed}:
                    ordered.append(next(next_index))
                elif isinstance(child, Tag):
                    ordered.append(child)
            for child in list(wrapper.find_all(recursive=False)):
                child.extract()
            for child in ordered:
                wrapper.append(child)

        # Swiper's captured transform and transition timing are runtime state;
        # keep all other inline sizing and CSS variables intact.
        if wrapper.has_attr("style"):
            rewrite_style(
                wrapper,
                drop={"transform", "transition-duration", "transition-delay"},
                append=["transform: translate3d(0px, 0px, 0px)"],
            )
        else:
            wrapper["style"] = "transform: translate3d(0px, 0px, 0px);"

        parent_classes = classes(wrapper.parent) if isinstance(wrapper.parent, Tag) else set()
        if "swiper-horizontal" in parent_classes:
            # A captured desktop width can make the clone overflow on mobile;
            # remove only that generic width, retaining margin/height and any
            # source-defined visual sizing.
            rewrite_style(wrapper, drop={"width"})
            for slide in wrapper.find_all(class_="swiper-slide", recursive=False):
                rewrite_style(slide, drop={"width"})

    # All rendered slides are inert; the clone's controller owns active state.
    for slide in root.select(".swiper-slide"):
        remove_classes(slide, transient_slide_classes)

    # Explicit carousel markers requested by the parent.  The wrappers contain
    # both the main offer/story controls and their own navigation/pagination.
    for selector, marker in (
        (".offer-highlight__slider", "offers"),
        (".feature__slider", "story"),
    ):
        for carousel in root.select(selector):
            carousel["data-qic-carousel"] = marker

    # Include the horizontal QIC Reads swiper too: it is outside feature__slider
    # in the rendered page and must remain navigable in the clone.
    for pagination in root.select(".swiper-pagination"):
        bullets = pagination.select(":scope > .swiper-pagination-bullet")
        for index, bullet in enumerate(bullets):
            bullet["data-qic-slide"] = str(index)
            bullet["role"] = "button"
            bullet["tabindex"] = "0"
            # The caller adds localized labels after this structural pass.


def mark_controls(root: Tag, locale: str) -> None:
    labels = LOCALE[locale]
    previous_tokens = {"swiper-btn-prev", "swiper-button-prev", "swiper-button-up"}
    next_tokens = {"swiper-btn-next", "swiper-button-next", "swiper-button-down"}

    for element in root.find_all(True):
        element_classes = classes(element)
        if element_classes & previous_tokens:
            element["data-qic-slide"] = "prev"
            element["role"] = "button"
            element["tabindex"] = "0"
            element["aria-label"] = labels["previous"]
        elif element_classes & next_tokens:
            element["data-qic-slide"] = "next"
            element["role"] = "button"
            element["tabindex"] = "0"
            element["aria-label"] = labels["next"]

    for pagination in root.select(".swiper-pagination"):
        for index, bullet in enumerate(pagination.select(":scope > .swiper-pagination-bullet")):
            bullet["data-qic-slide"] = str(index)
            bullet["role"] = "button"
            bullet["tabindex"] = "0"
            bullet["aria-label"] = labels["slide"].format(number=index + 1)


def set_action(tag: Tag, action: str) -> None:
    # Do not annotate a button which is nested in an existing link: the anchor
    # remains the single navigation target and receives no competing action.
    if tag.name == "button" and tag.find_parent("a") is not None:
        return
    tag["data-qic-action"] = action


def mark_actions(root: Tag, locale: str) -> None:
    labels = LOCALE[locale]
    nav = root if root.name == "nav" and "navbar" in classes(root) else root.select_one("nav.navbar")
    if nav is not None:
        burger = nav.select_one(".navbar__burger")
        if burger is not None:
            set_action(burger, "menu")
            burger["role"] = "button"
            burger["tabindex"] = "0"
            burger["aria-label"] = labels["burger_label"]

        renew = nav.select_one('[data-test="renew-header"]')
        if renew is not None:
            set_action(renew, "renew")

        # The data-test is on a visual wrapper; the nested button is the actual
        # clickable label in the captured markup.
        claims_wrapper = nav.select_one('[data-test="claims-header"]')
        if claims_wrapper is not None:
            claims_button = claims_wrapper.select_one("button")
            set_action(claims_button or claims_wrapper, "claims")

        login_wrapper = nav.select_one('[data-test="login-header"]')
        if login_wrapper is not None:
            login_button = login_wrapper.select_one("button")
            set_action(login_button or login_wrapper, "login")

        for language_button in nav.select('[data-test$="-lang-header"]'):
            set_action(language_button, "language")

        # Rendered pages have used both wrapper data-tests and plain label
        # buttons across releases, so retain the text fallback for en variants.
        for button in nav.select("button"):
            label = folded(text_label(button))
            if label in labels["renew_labels"]:
                set_action(button, "renew")
            elif label in labels["claims_labels"]:
                set_action(button, "claims")
            elif label in labels["login_labels"]:
                set_action(button, "login")

    # Mobile shortcut anchors can be JS-driven or lack href in another capture;
    # action markers preserve their source classes and dimensions either way.
    for shortcut in root.select("a.offer-main__shortcuts-item"):
        test = folded(str(shortcut.get("data-test", "")))
        label = folded(text_label(shortcut))
        if test == "file-claim-main" or label in labels["claims_labels"]:
            set_action(shortcut, "claims")
        elif test == "insurance-renewal-main" or label in labels["renew_labels"]:
            set_action(shortcut, "renew")

    for button in root.select("button"):
        label = folded(text_label(button))
        if label in labels["callback_labels"]:
            set_action(button, "callback")
        elif label in labels["support_labels"]:
            set_action(button, "support")
        elif label in labels["health_labels"]:
            set_action(button, "health-support")
        elif label in labels["reads_labels"]:
            set_action(button, "reads")


def derive_footer_groups(root: Tag, locale: str) -> dict[str, object]:
    """Derive action/link data from actual footer headings and link groups."""
    footer = root.select_one("footer")
    groups: list[dict[str, object]] = []
    if footer is not None:
        links_root = footer.select_one(".footer__links")
        if links_root is not None:
            for item in links_root.find_all("div", class_="footer__links-item", recursive=False):
                heading = item.find(["h5", "h4"], recursive=False)
                if heading is None:
                    continue
                links: list[dict[str, str]] = []
                for anchor in item.select("a[href]"):
                    label = text_label(anchor)
                    if not label:
                        continue
                    links.append({"label": label, "href": str(anchor["href"])})
                groups.append({"label": text_label(heading), "links": links})

    claims_label = LOCALE[locale]["footer_claims"]
    support_label = LOCALE[locale]["footer_support"]
    claims: list[dict[str, str]] = []
    support: list[dict[str, str]] = []
    for group in groups:
        label = str(group["label"])
        if folded(label) == folded(claims_label):
            claims = list(group["links"])  # type: ignore[arg-type]
        if folded(label) == folded(support_label):
            support = list(group["links"])  # type: ignore[arg-type]

    return {"groups": groups, "claims": claims, "support": support}


def build_snapshot(input_path: Path, output_path: Path, locale: str) -> dict[str, object]:
    source = input_path.read_text(encoding="utf-8")
    # html5lib is required here: it repairs the browser DOM and preserves SVG
    # XML-cased attributes such as viewBox/linearGradient/stop-color.
    soup = BeautifulSoup(source, "html5lib")
    root = soup.select_one("#__nuxt")
    if root is None:
        raise RuntimeError(f"Missing #__nuxt in {input_path}")

    remove_runtime_artifacts(root)
    normalize_links(root, locale)
    normalize_swipers(root)
    mark_controls(root, locale)
    mark_actions(root, locale)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(str(root).strip() + "\n", encoding="utf-8")
    return derive_footer_groups(root, locale)


def build_menu_snapshot(input_path: Path, output_path: Path, locale: str) -> None:
    """Extract and sanitize only the rendered expanded nav.navbar fragment."""
    source = input_path.read_text(encoding="utf-8")
    soup = BeautifulSoup(source, "html5lib")
    root = soup.select_one("#__nuxt")
    nav = root.select_one("nav.navbar") if root is not None else None
    if nav is None:
        raise RuntimeError(f"Missing #__nuxt nav.navbar in {input_path}")

    remove_runtime_artifacts(nav)
    normalize_links(nav, locale)
    mark_actions(nav, locale)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(str(nav).strip() + "\n", encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--en",
        type=Path,
        default=Path("/home/ubuntu/browser_html/qic_online_en_1794993371429.html"),
    )
    parser.add_argument(
        "--ar",
        type=Path,
        default=Path("/home/ubuntu/browser_html/qic_online_ar_1794993203839.html"),
    )
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR)
    parser.add_argument("--actions", type=Path, default=DEFAULT_ACTIONS)
    parser.add_argument("--en-menu", type=Path, default=None)
    parser.add_argument("--ar-menu", type=Path, default=None)
    args = parser.parse_args()

    args.output_dir.mkdir(parents=True, exist_ok=True)
    action_map: OrderedDict[str, object] = OrderedDict()
    action_map["en"] = build_snapshot(args.en, args.output_dir / "en.html", "en")
    action_map["ar"] = build_snapshot(args.ar, args.output_dir / "ar.html", "ar")
    if (args.en_menu is None) != (args.ar_menu is None):
        parser.error("--en-menu and --ar-menu must be provided together")
    if args.en_menu is not None and args.ar_menu is not None:
        build_menu_snapshot(args.en_menu, args.output_dir / "en-menu.html", "en")
        build_menu_snapshot(args.ar_menu, args.output_dir / "ar-menu.html", "ar")
    args.actions.parent.mkdir(parents=True, exist_ok=True)
    args.actions.write_text(
        json.dumps(action_map, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    main()
