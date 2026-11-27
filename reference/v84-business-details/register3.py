#!/usr/bin/env python3
"""Idempotently register /{ar,en}/bs-inquiry/coverage/<cover route> and /result."""
import json, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
COVERS = ["property-all-risks","cybersecurity","third-party-liability","business-interruption",
          "money-insurance","fidelity-guarantee","group-personal-accident","workmen-compensation","other"]
TITLE = {"property-all-risks":"Property all risks","cybersecurity":"Cybersecurity",
  "third-party-liability":"Third-party liability","business-interruption":"Business interruption",
  "money-insurance":"Money insurance","fidelity-guarantee":"Fidelity guarantee",
  "group-personal-accident":"Group personal accident","workmen-compensation":"Workmen compensation",
  "other":"Other coverage"}
PAGES = []
for i, c in enumerate(COVERS):
    prev = "bs-inquiry/coverage/addons" if i == 0 else f"bs-inquiry/coverage/{COVERS[i-1]}"
    nxt = f"bs-inquiry/coverage/{COVERS[i+1]}" if i+1 < len(COVERS) else "bs-inquiry/coverage/result"
    PAGES.append((f"bs-inquiry/coverage/{c}", f"cover-{c}", f"{TITLE[c]} | QIC", prev, nxt))
PAGES.append(("bs-inquiry/coverage/result", "result", "We got your info! | QIC", f"bs-inquiry/coverage/{COVERS[-1]}", None))
BLOCK = {
  "ar": "معاينة محلية لخطوة «{t}» الأصلية، وهي بالإنجليزية فقط في الأصل حتى على المسار /ar. تبقى القيم في ذاكرة الصفحة فقط، دون URL أو تخزين أو إرسال.",
  "en": "Local preview of the source «{t}» step (English-only at the source). Values stay in page memory only — no URL, storage or network send.",
}
cap_p = root / "client/src/lib/original-flow-pages.json"
caps = json.loads(cap_p.read_text())
have = {(c["productId"], c["locale"], c["route"]) for c in caps["captures"]}
for c in caps["captures"]:
    if c["productId"] == "business" and c["route"] == "bs-inquiry/coverage/addons":
        c["nextRoute"] = "bs-inquiry/coverage/property-all-risks"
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
print(len(caps["captures"]), len(man["routes"]))
