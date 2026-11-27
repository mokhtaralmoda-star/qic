#!/usr/bin/env python3
"""Idempotently register /{ar,en}/bs-inquiry/details in the capture + route manifests."""
import json, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
TITLE = "Company details | QIC"
BLOCK = {
  "ar": "معاينة محلية لصفحة «Company details» الأصلية، وهي بالإنجليزية فقط في الأصل حتى على المسار /ar. تبقى القيم في ذاكرة الصفحة فقط، دون URL أو تخزين أو إرسال.",
  "en": "Local preview of the source «Company details» step (English-only at the source). Values stay in page memory only — no URL, storage or network send.",
}
cap_p = root / "client/src/lib/original-flow-pages.json"
caps = json.loads(cap_p.read_text())
have = {(c["productId"], c["locale"], c["route"]) for c in caps["captures"]}
for loc in ("ar", "en"):
    if ("business", loc, "bs-inquiry/details") in have:
        continue
    caps["captures"].append({
        "productId": "business", "locale": loc, "route": "bs-inquiry/details",
        "entryRoute": "business-shield", "title": TITLE,
        "htmlKey": f"business/{loc}-details.html",
        "styleHref": f"/qic-pages/business-flow-details-{loc}.css",
        "sourceUrl": f"https://b2b.qic.online/{loc}/bs-inquiry/details/",
        "blocker": BLOCK[loc], "previousRoute": "business-shield",
        "nextRoute": "bs-inquiry/coverage/selection",
        "entry": False, "sourceFailures": [],
    })
cap_p.write_text(json.dumps(caps, ensure_ascii=False, indent=2) + "\n")
man_p = root / "client/public/manus-routes.json"
man = json.loads(man_p.read_text())
paths = {r["path"] for r in man["routes"]}
for loc in ("ar", "en"):
    p = f"/{loc}/bs-inquiry/details"
    if p not in paths:
        man["routes"].append({"path": p, "title": TITLE})
man_p.write_text(json.dumps(man, ensure_ascii=False, indent=2) + "\n")
