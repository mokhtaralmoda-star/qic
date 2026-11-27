import json
from playwright.sync_api import sync_playwright
posts=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/chromium",args=["--no-sandbox"])
    pg=b.new_page(viewport={"width":1440,"height":900})
    def route(r):
        q=r.request
        if q.method!="GET":
            posts.append((q.method,q.url)); r.fulfill(status=200,content_type="application/json",body="{}")
        else: r.continue_()
    pg.route("**/*",route)
    pg.goto("https://b2b.qic.online/en/bs-inquiry/details/?companyName=Test%20Co&phone=97430000000&businessType=Shops&officeAddress=Test%20street&email=test%40example.com",wait_until="networkidle"); pg.wait_for_timeout(2000)
    # fill remaining
    inp=pg.locator('input[data-test="InputQC"]')
    print(inp.count())
    pg.screenshot(path="/tmp/v84/o1.png")
    b.close()
