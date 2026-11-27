#!/usr/bin/env python3
"""Idempotently register /{ar,en}/bs-inquiry/coverage/{selection,addons}."""
import json, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
PAGES = [
  ("bs-inquiry/coverage/selection", "coverage-selection", "Choose coverage | QIC", "bs-inquiry/details", "bs-inquiry/coverage/addons"),
  ("bs-inquiry/coverage/addons", "coverage-addons", "Choose add-ons | QIC", "bs-inquiry/coverage/selection", None),
]
BLOCK = {
  "ar": "معاينة محلية لخطوة «{t}» الأصلية، وهي بالإنجليزية فقط في الأصل حتى على المسار /ar. تبقى القيم في ذاكرة الصفحة فقط، دون URL أو تخزين أو إرسال.",
  "en": "Local preview of the source «{t}» step (English-only at the source). Values stay in page memory only — no URL, storage or network send.",
}
cap_p = root / "client/src/lib/original-flow-pages.json"
caps = json.loads(cap_p.read_text())
have = {(c["productId"], c["locale"], c["route"]) for c in caps["captures"]}
for c in caps["captures"]:
    if c["productId"] == "business" and c["route"] == "bs-inquiry/details":
        c["nextRoute"] = "bs-inquiry/coverage/selection"
for route, key, title, prev, nxt in PAGES:
    for loc in ("ar", "en"):
        if ("business", loc, route) in have: continue
        e = {
            "productId": "business", "locale": loc, "route": route,
            "entryRoute": "business-shield", "title": title,
            "htmlKey": f"business/{loc}-{key}.html",
            "styleHref": f"/qic-pages/business-flow-details-{loc}.css",
            "sourceUrl": f"https://b2b.qic.online/en/{route}/",
            "blocker": BLOCK[loc].format(t=title.split(" |")[0]), "previousRoute": prev,
        }
        if nxt: e["nextRoute"] = nxt
        e.update({"entry": False, "sourceFailures": []})
        caps["captures"].append(e)
cap_p.write_text(json.dumps(caps, ensure_ascii=False, indent=2) + "\n")
man_p = root / "client/public/manus-routes.json"
man = json.loads(man_p.read_text())
paths = {r["path"] for r in man["routes"]}
for route, key, title, *_ in PAGES:
    for loc in ("ar", "en"):
        p = f"/{loc}/{route}"
        if p not in paths: man["routes"].append({"path": p, "title": title})
man_p.write_text(json.dumps(man, ensure_ascii=False, indent=2) + "\n")
