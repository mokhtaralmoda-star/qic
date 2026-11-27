from playwright.sync_api import sync_playwright
import re
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/chromium",args=["--no-sandbox"])
    pg=b.new_page(viewport={"width":1440,"height":900})
    pg.goto("https://b2b.qic.online/en/bs-inquiry/details/",wait_until="networkidle"); pg.wait_for_timeout(2500)
    pg.locator('[data-test="company-details-business-type-select-input"]').click(); pg.wait_for_timeout(500)
    h=pg.evaluate("""()=>{const o=document.querySelector('.ds-dropdown-option'); let n=o; while(n&&n.parentElement&&n.parentElement!==document.body&&!n.parentElement.id) n=n.parentElement; return [n?n.outerHTML:null, document.querySelector('#app').contains(o)]}""")
    open("dd-body.html","w").write(str(h[1])+"\n"+(h[0] or ""))
    pg.locator('.ds-dropdown-option').nth(1).click(); pg.wait_for_timeout(400)
    open("dd-selected.html","w").write(pg.inner_html("#app"))
    pg.locator('[data-test="company-details-business-type-select-input"]').click(); pg.wait_for_timeout(400)
    h=pg.evaluate("""()=>{const o=document.querySelector('.ds-dropdown-option'); let n=o; while(n&&n.parentElement&&n.parentElement!==document.body&&!n.parentElement.id) n=n.parentElement; return n?n.outerHTML:null}""")
    open("dd-reopen.html","w").write(h or "")
    pg.screenshot(path="s-ddsel.png")
    b.close()
