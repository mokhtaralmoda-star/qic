from playwright.sync_api import sync_playwright
import re
log=[]
def start(TYPE=3, headless=True, addall=True, stub=False):
    global p,b,pg
    p=sync_playwright().start()
    b=p.chromium.launch(executable_path="/usr/bin/chromium",args=["--no-sandbox"])
    pg=b.new_page(viewport={"width":1440,"height":900})
    def route(r):
        q=r.request
        if q.method not in("GET","HEAD","OPTIONS"):
            log.append((q.method,q.url,(q.post_data or "")[:300])); r.fulfill(status=200,content_type="application/json",body="{}")
        else: r.continue_()
    pg.route("**/*",route)
    if stub:
        pg.route(re.compile(r".*recaptcha.*"),lambda r:r.fulfill(status=200,content_type="application/javascript",body="window.grecaptcha={ready:function(c){c()},execute:function(){return Promise.resolve('x')},render:function(){return 0}};"))
    for _t in range(4):
        try:
            pg.goto("https://b2b.qic.online/en/bs-inquiry/details/",wait_until="commit",timeout=90000); break
        except Exception as e: print("retry goto",e.__class__.__name__)
    pg.wait_for_selector('[data-test="company-details-company-name-input"]',timeout=60000); pg.wait_for_timeout(1500)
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
    for _ in range(14 if addall else 0):
        btn=pg.locator('.coverage-card button.ds-base-button--primary')
        if btn.count()==0: break
        btn.first.click(); pg.wait_for_timeout(120)
    pg.click('.company-bar__footer-action button'); pg.wait_for_timeout(2000)
    for _ in range(8 if addall else 0):
        btn=pg.locator('.coverage-card button.ds-base-button--primary')
        if btn.count()==0: break
        btn.first.click(); pg.wait_for_timeout(120)
    pg.click('.company-bar__footer-action button'); pg.wait_for_timeout(2500)
def snap(name,full=True):
    open(f"chain/x-{name}.html","w").write(pg.inner_html("#app")); pg.screenshot(path=f"chain/x-{name}.png",full_page=full); print("saved",name)
def nxt(): pg.locator('.company-bar__footer-action button').click(); pg.wait_for_timeout(1500)
