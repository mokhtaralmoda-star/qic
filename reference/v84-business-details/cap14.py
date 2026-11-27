import json,re,sys
from playwright.sync_api import sync_playwright
TYPE=int(sys.argv[1]) if len(sys.argv)>1 else 3  # contractors default
log=[]
def route_name(pg): return pg.url.split('/coverage/')[-1].split('?')[0].strip('/')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/chromium",args=["--no-sandbox"])
    pg=b.new_page(viewport={"width":1440,"height":900})
    def route(r):
        q=r.request
        if q.method not in("GET","HEAD","OPTIONS"):
            log.append(("POST",q.url,(q.post_data or "")[:300])); r.fulfill(status=200,content_type="application/json",body="{}")
        else: r.continue_()
    pg.route("**/*",route)
    pg.goto("https://b2b.qic.online/en/bs-inquiry/details/",wait_until="domcontentloaded",timeout=60000); pg.wait_for_selector("[data-test=\"company-details-company-name-input\"]",timeout=60000); pg.wait_for_timeout(1500)
    pg.fill('[data-test="company-details-company-name-input"]',"Test Co")
    pg.locator('[data-test="company-details-business-type-select-input"]').click(); pg.wait_for_timeout(300)
    pg.locator('.ds-dropdown-option').nth(TYPE).click(); pg.wait_for_timeout(200)
    pg.fill('[data-test="company-details-po-box-address-input"]',"12345")
    pg.fill('[data-test="company-details-office-address-input"]',"Test street")
    pg.click('[data-test="InputQC"]'); pg.wait_for_timeout(300)
    pg.click('[data-dp-element="overlay-year"]'); pg.wait_for_timeout(300)
    pg.locator('[data-test-id="2010"]').click(); pg.wait_for_timeout(300)
    pg.locator('#dp-2010-11-15, [data-test-id="dp-2010-11-15"]').first.click(); pg.wait_for_timeout(300)
    pg.fill('[data-test="company-details-annual-turnover-input"]',"1000000")
    pg.fill('[data-test="company-details-email-input-input"]',"test@example.com")
    pg.click('[data-test="company-details-phone-input-input"]'); pg.keyboard.type("30000000")
    pg.click('button:has-text("Continue")'); pg.wait_for_timeout(2500)
    for _ in range(14):
        btn=pg.locator('.coverage-card button.ds-base-button--primary')
        if btn.count()==0: break
        btn.first.click(); pg.wait_for_timeout(120)
    pg.click('.company-bar__footer-action button'); pg.wait_for_timeout(2000)
    for _ in range(8):
        btn=pg.locator('.coverage-card button.ds-base-button--primary')
        if btn.count()==0: break
        btn.first.click(); pg.wait_for_timeout(120)
    pg.click('.company-bar__footer-action button'); pg.wait_for_timeout(2500)
    seen=[]
    for i in range(20):
        name=route_name(pg)
        if name in seen and name!="": print("loop",name); break
        seen.append(name); print(i,name)
        open(f"chain/{i:02d}-{name}.html","w").write(pg.inner_html("#app")); pg.screenshot(path=f"chain/{i:02d}-{name}.png",full_page=True)
        if name=="result": break
        # empty continue -> errors
        pg.locator('.company-bar__footer-action button').click(); pg.wait_for_timeout(1200)
        open(f"chain/{i:02d}-{name}-errors.html","w").write(pg.inner_html("#app")); pg.screenshot(path=f"chain/{i:02d}-{name}-errors.png",full_page=True)
        # generic fill
        for _ in range(3):
            for inp in pg.locator('main input[type=text], #app input[type=text]:not([readonly]), #app input[type=number], #app input:not([type])').all():
                try:
                    if inp.is_visible() and not inp.input_value(): inp.fill("1000")
                except Exception as e: pass
            for lab in pg.locator('#app .ds-base-radio, #app [role=radiogroup]').all()[:0]: pass
            # click "No" options
            for no in pg.locator('#app label:has-text("No"), #app .ds-base-radio:has-text("No")').all():
                try:
                    if no.is_visible(): no.click(timeout=500)
                except Exception: pass
        open(f"chain/{i:02d}-{name}-filled.html","w").write(pg.inner_html("#app")); pg.screenshot(path=f"chain/{i:02d}-{name}-filled.png",full_page=True)
        pg.locator('.company-bar__footer-action button').click(); pg.wait_for_timeout(2000)
        n2=route_name(pg)
        if n2==name:
            open(f"chain/{i:02d}-{name}-stuck.html","w").write(pg.inner_html("#app")); pg.screenshot(path=f"chain/{i:02d}-{name}-stuck.png",full_page=True)
            print("  STUCK",name); break
    print([l[:2] for l in log if "sentry" not in l[1]]); b.close()
