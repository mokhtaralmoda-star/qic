from playwright.sync_api import sync_playwright
reqs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/chromium",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":1440,"height":900})
    pg=ctx.new_page()
    def handle(route,request):
        if request.method not in ("GET","HEAD","OPTIONS") and "qic.online" in request.url:
            reqs.append(("BLOCKED",request.method,request.url)); route.abort(); return
        route.continue_()
    pg.route("**/*",handle)
    pg.on("request",lambda r: reqs.append((r.method,r.url)) if "qic.online" in r.url and ("api" in r.url or r.method!="GET") else None)
    pg.goto("https://b2b.qic.online/en/bs-inquiry/details/",wait_until="networkidle"); pg.wait_for_timeout(2500)
    # need help
    pg.locator('[data-test="need-help-button"]').click(); pg.wait_for_timeout(700)
    open("help-open.html","w").write(pg.inner_html("#app")); pg.screenshot(path="s-help.png")
    pg.keyboard.press("Escape"); pg.mouse.click(700,300); pg.wait_for_timeout(300)
    pg.fill('[data-test="company-details-company-name-input"]',"Test Co")
    pg.locator('[data-test="company-details-business-type-select-input"]').click(); pg.wait_for_timeout(300)
    pg.locator('.ds-dropdown-option').first.click(); pg.wait_for_timeout(200)
    pg.fill('[data-test="company-details-po-box-address-input"]',"12345")
    pg.fill('[data-test="company-details-office-address-input"]',"Test street")
    pg.click('[data-test="InputQC"]'); pg.wait_for_timeout(400)
    pg.click('[data-dp-element="overlay-year"]'); pg.wait_for_timeout(300)
    pg.locator('[data-test-id="2010"]').click(); pg.wait_for_timeout(300)
    pg.locator('#dp-2010-11-15, [data-test-id="dp-2010-11-15"]').first.click(); pg.wait_for_timeout(300)
    pg.fill('[data-test="company-details-annual-turnover-input"]',"1000000")
    pg.fill('[data-test="company-details-email-input-input"]',"test@example.com")
    pg.click('[data-test="company-details-phone-input-input"]'); pg.keyboard.type("30000000")
    pg.screenshot(path="s-filled.png")
    open("filled.html","w").write(pg.inner_html("#app"))
    print(pg.input_value('[data-test="company-details-annual-turnover-input"]'), pg.input_value('[data-test="InputQC"]'))
    pg.click('button:has-text("Continue")'); pg.wait_for_timeout(4000)
    print("URL",pg.url)
    open("next.html","w").write(pg.inner_html("#app")); pg.screenshot(path="s-next.png",full_page=True)
    b.close()
print(reqs)
