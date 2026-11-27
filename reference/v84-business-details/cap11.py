import json
from playwright.sync_api import sync_playwright
out={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/chromium",args=["--no-sandbox"])
    for idx in range(9):
        pg=b.new_page(viewport={"width":1440,"height":900})
        pg.route("**/*",lambda r: r.fulfill(status=200,content_type="application/json",body="{}") if r.request.method not in("GET","HEAD","OPTIONS") else r.continue_())
        pg.goto("https://b2b.qic.online/en/bs-inquiry/details/",wait_until="networkidle"); pg.wait_for_timeout(2000)
        pg.fill('[data-test="company-details-company-name-input"]',"Test Co")
        pg.locator('[data-test="company-details-business-type-select-input"]').click(); pg.wait_for_timeout(300)
        opt=pg.locator('.ds-dropdown-option').nth(idx); name=opt.inner_text().strip(); opt.click(); pg.wait_for_timeout(200)
        pg.fill('[data-test="company-details-po-box-address-input"]',"12345")
        pg.fill('[data-test="company-details-office-address-input"]',"Test street")
        pg.click('[data-test="InputQC"]'); pg.wait_for_timeout(300)
        pg.click('[data-dp-element="overlay-year"]'); pg.wait_for_timeout(300)
        pg.locator('[data-test-id="2010"]').click(); pg.wait_for_timeout(300)
        pg.locator('#dp-2010-11-15, [data-test-id="dp-2010-11-15"]').first.click(); pg.wait_for_timeout(300)
        pg.fill('[data-test="company-details-annual-turnover-input"]',"1000000")
        pg.fill('[data-test="company-details-email-input-input"]',"test@example.com")
        pg.click('[data-test="company-details-phone-input-input"]'); pg.keyboard.type("30000000")
        pg.click('button:has-text("Continue")'); pg.wait_for_timeout(3000)
        cards=pg.evaluate("""()=>[...document.querySelectorAll('.coverage-card')].map(c=>[c.querySelector('h6')?.innerText, (c.querySelector('button')?.innerText||c.querySelector('.badge')?.innerText||'').trim()])""")
        cnt=pg.evaluate("()=>document.querySelector('.company-bar__footer .heading-6')?.innerText")
        r={"type":name,"url":pg.url,"cnt":cnt,"cards":cards}
        pg.click('.company-bar__footer-action button'); pg.wait_for_timeout(2500)
        r["addons_url"]=pg.url
        r["addons"]=pg.evaluate("""()=>[...document.querySelectorAll('.coverage-card')].map(c=>[c.querySelector('h6')?.innerText,c.querySelector('.coverage-card__description')?.innerText])""")
        r["addons_cnt"]=pg.evaluate("()=>document.querySelector('.company-bar__footer .heading-6')?.innerText")
        out[name]=r
        print(name,cnt,[c[0][:14] for c in cards],"| addons",[a[0] for a in r["addons"]],r["addons_cnt"])
        pg.close()
    b.close()
json.dump(out,open("types-inapp.json","w"),ensure_ascii=False,indent=1)
