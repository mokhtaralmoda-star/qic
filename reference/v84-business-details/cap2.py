from playwright.sync_api import sync_playwright
import re
def clean(h):
    h=re.sub(r'data:image/svg\+xml,[^"]{300,}','data:SVG',h)
    return h
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/chromium")
    pg=b.new_page(viewport={"width":1440,"height":900})
    pg.goto("https://b2b.qic.online/en/bs-inquiry/details/",wait_until="domcontentloaded")
    pg.wait_for_timeout(5000)
    open("empty.html","w").write(pg.inner_html("#app"))
    pg.screenshot(path="s-empty.png")
    pg.click('button:has-text("Continue")'); pg.wait_for_timeout(800)
    open("errors.html","w").write(pg.inner_html("#app")); pg.screenshot(path="s-errors.png")
    pg.click('[data-test="company-details-business-type-select-input"]'); pg.wait_for_timeout(600)
    open("dropdown.html","w").write(pg.inner_html("#app")); pg.screenshot(path="s-dropdown.png")
    pg.keyboard.press("Escape")
    pg.click('[data-test="company-details-business-type-select-input"]'); pg.wait_for_timeout(300)
    pg.locator('.ds-dropdown-option').first.click(); pg.wait_for_timeout(300)
    pg.click('[data-test="InputQC"]'); pg.wait_for_timeout(800)
    open("calendar.html","w").write(pg.inner_html("#app")); pg.screenshot(path="s-calendar.png")
    b.close()
