from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/chromium",args=["--no-sandbox"])
    pg=b.new_page(viewport={"width":1440,"height":900})
    pg.goto("https://b2b.qic.online/en/bs-inquiry/details/",wait_until="networkidle"); pg.wait_for_timeout(2500)
    pg.locator('[data-test="need-help-button"]').click(); pg.wait_for_timeout(700)
    h=pg.evaluate("""()=>[...document.body.children].filter(n=>n.id!=='app'&&n.tagName!=='SCRIPT').map(n=>n.outerHTML)""")
    open("help-body.html","w").write("\n=====\n".join(h))
    pg.keyboard.press("Escape"); pg.wait_for_timeout(400)
    print(pg.evaluate("""()=>[...document.body.children].filter(n=>n.id!=='app'&&n.tagName!=='SCRIPT').length"""))
    pg.locator('[data-test="need-help-button"]').click(); pg.wait_for_timeout(500)
    pg.mouse.click(100,100); pg.wait_for_timeout(400)
    print(pg.evaluate("""()=>[...document.body.children].filter(n=>n.id!=='app'&&n.tagName!=='SCRIPT').length"""))
    b.close()
