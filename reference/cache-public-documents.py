#!/usr/bin/env python3
"""Cache referenced public QIC wording/privacy PDFs only; no insurance APIs."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from urllib.parse import urlsplit
import json
import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "client/public"
DEST = PUBLIC / "qic-product-assets"
MAP = ROOT / "client/src/lib/qic-document-map.json"


def collect_urls():
    urls = set()
    for page in (ROOT / "client/src/lib/products").glob("*/*.html"):
        soup = BeautifulSoup(page.read_text(), "html.parser")
        for anchor in soup.select("a[href]"):
            href = anchor.get("href", "")
            if href.startswith("/pdf/"):
                href = "https://qic.online" + href
            url = urlsplit(href)
            if (url.scheme == "https" and url.hostname == "qic.online"
                    and url.path.startswith("/pdf/") and url.path.endswith(".pdf")
                    and not url.query):
                clean = href.split("#", 1)[0]
                urls.add(requests.Request("GET", clean).prepare().url)
    return sorted(urls)


def cache_document(url):
    name = sha256(url.encode()).hexdigest()[:20] + ".pdf"
    target = DEST / name
    if not target.exists():
        response = requests.get(url, timeout=25)
        response.raise_for_status()
        if not response.content.startswith(b"%PDF"):
            raise ValueError("Public document response was not a PDF")
        target.write_bytes(response.content)
    if not target.read_bytes().startswith(b"%PDF"):
        raise ValueError("Invalid cached public document")
    return url, "/qic-product-assets/" + name


if __name__ == "__main__":
    DEST.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=4) as pool:
        mapping = dict(pool.map(cache_document, collect_urls()))
    MAP.write_text(json.dumps(mapping, indent=2) + "\n")
    print(f"Cached {len(mapping)} referenced public PDFs")
