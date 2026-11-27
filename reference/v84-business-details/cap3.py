from playwright.sync_api import sync_playwright
import re
def c(h):
    h=re.sub(r'data:image/svg\+xml,[^"]{200,}','data:SVG',h)
    return h
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/chromium")
    pg=b.new_page(viewport={"width":1440,"height":900})
    pg.goto("https://b2b.qic.online/en/bs-inquiry/details/",wait_until="domcontentloaded")
    pg.wait_for_timeout(4000)
    ph='[data-test="company-details-phone-input-input"]'
    pg.click(ph); pg.keyboard.type("30000000"); pg.wait_for_timeout(300)
    print("PHONE VAL:",pg.input_value(ph))
    open("ph-valid.html","w").write(pg.inner_html('[data-test="company-details-phone-input"]'))
    pg.fill('[data-test="company-details-email-input-input"]',"bad"); 
    pg.click('[data-test="company-details-info-receiving-agreement-checkbox-root"]'); pg.wait_for_timeout(300)
    open("cb-on.html","w").write(pg.inner_html('[data-test="company-details-info-receiving-agreement-checkbox-root"]'))
    pg.fill('[data-test="company-details-annual-turnover-input"]',"1234567")
    print("TURN:",pg.input_value('[data-test="company-details-annual-turnover-input"]'))
    pg.click('button:has-text("Continue")'); pg.wait_for_timeout(500)
    open("errs2.html","w").write(pg.inner_html("#app"))
    print([e.inner_text() for e in pg.locator('.ds-errors-list').all()])
    # calendar
    pg.click('[data-test="InputQC"]'); pg.wait_for_timeout(500)
    open("cal-open.html","w").write(pg.inner_html('[data-test="company-details-date-of-establishment-input"]'))
    print("hdr:",pg.locator('.dp__menu').inner_text()[:80].replace("\n"," | "))
    # click a day: first enabled
    days=pg.locator('.dp__calendar_item:not(.dp__calendar_item--disabled) .ds-base-calendar-menu-day')
    print("enabled days",days.count())
    days.nth(0).click(); pg.wait_for_timeout(400)
    print("DATE VAL:",pg.input_value('[data-test="InputQC"]'))
    open("cal-picked.html","w").write(pg.inner_html('[data-test="company-details-date-of-establishment-input"]'))
    pg.screenshot(path="s-picked.png")
    b.close()
