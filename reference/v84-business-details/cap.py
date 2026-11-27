from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/chromium")
    for loc in ["en","ar"]:
        pg=b.new_page(viewport={"width":1440,"height":900})
        reqs=[]
        pg.on("request",lambda r: reqs.append(r.url) if "qic" in r.url else None)
        pg.goto(f"https://b2b.qic.online/{loc}/bs-inquiry/details/?companyName=Test+Co&phone=97430000000&businessType=shops&officeAddress=Doha&email=test@example.com",wait_until="domcontentloaded")
        pg.wait_for_timeout(6000)
        print(loc,pg.url)
        pg.screenshot(path=f"/tmp/b2b/orig-{loc}.png")
        open(f"/tmp/b2b/orig-{loc}.dom.html","w").write(pg.content())
        print(len(pg.content()))
        for r in sorted(set(reqs))[:25]: print("  ",r[:140])
        pg.close()
    b.close()
