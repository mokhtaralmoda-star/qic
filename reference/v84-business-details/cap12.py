import json,re
from playwright.sync_api import sync_playwright
log=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/chromium",args=["--no-sandbox"])
    pg=b.new_page(viewport={"width":1440,"height":900})
    def route(r):
        q=r.request
        if q.method not in("GET","HEAD","OPTIONS"):
            log.append(("POST",q.url,(q.post_data or "")[:200])); r.fulfill(status=200,content_type="application/json",body="{}")
        else: r.continue_()
    pg.route("**/*",route)
    pg.goto("https://b2b.qic.online/en/bs-inquiry/details/",wait_until="networkidle"); pg.wait_for_timeout(2000)
    pg.fill('[data-test="company-details-company-name-input"]',"Test Co")
    pg.locator('[data-test="company-details-business-type-select-input"]').click(); pg.wait_for_timeout(300)
    pg.locator('.ds-dropdown-option').nth(2).click(); pg.wait_for_timeout(200)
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
    # add all coverage
    for _ in range(12):
        btn=pg.locator('.coverage-card button.ds-base-button--primary')
        if btn.count()==0: break
        btn.first.click(); pg.wait_for_timeout(150)
    print(pg.inner_text('.company-bar__footer').replace("\n"," | "))
    open("chain/selection-all.html","w").write(pg.inner_html("#app")); pg.screenshot(path="chain/selection-all.png",full_page=True)
    pg.click('.company-bar__footer-action button'); pg.wait_for_timeout(2000)
    for _ in range(6):
        btn=pg.locator('.coverage-card button.ds-base-button--primary')
        if btn.count()==0: break
        btn.first.click(); pg.wait_for_timeout(150)
    open("chain/addons-all.html","w").write(pg.inner_html("#app")); pg.screenshot(path="chain/addons-all.png")
    print(pg.inner_text('.company-bar__body').replace("\n"," | "))
    pg.click('.company-bar__footer-action button'); pg.wait_for_timeout(2500)
    for i in range(14):
        route_name=pg.url.split('/coverage/')[-1].split('?')[0].strip('/')
        print(i,route_name)
        open(f"chain/{i:02d}-{route_name}.html","w").write(pg.inner_html("#app")); pg.screenshot(path=f"chain/{i:02d}-{route_name}.png",full_page=True)
        if route_name=="result": break
        # try continue empty
        pg.locator('.company-bar__footer-action button, .company-bar button.ds-base-button--primary').last.click(); pg.wait_for_timeout(1500)
        r2=pg.url.split('/coverage/')[-1].split('?')[0].strip('/')
        if r2==route_name:
            open(f"chain/{i:02d}-{route_name}-errors.html","w").write(pg.inner_html("#app")); pg.screenshot(path=f"chain/{i:02d}-{route_name}-errors.png",full_page=True)
            print("  stuck on",route_name,"(validation)")
            break
    print(log)
    b.close()
