import json, urllib.parse
from playwright.sync_api import sync_playwright
types=["Shops","Restaurants","Offices","Contractors","Schools","Garages","Saloons","Gyms","Clinics","المتاجر","المطاعم"]
out={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/chromium",args=["--no-sandbox"])
    for t in types:
        pg=b.new_page(viewport={"width":1440,"height":900})
        pg.route("**/*",lambda r: r.abort() if r.request.method not in("GET","HEAD","OPTIONS") else r.continue_())
        q=urllib.parse.urlencode({"companyName":"Test Co","phone":"97430000000","businessType":t,"officeAddress":"Test street","email":"test@example.com"})
        pg.goto("https://b2b.qic.online/en/bs-inquiry/coverage/selection/?"+q,wait_until="networkidle"); pg.wait_for_timeout(2500)
        cards=pg.evaluate("""()=>[...document.querySelectorAll('.coverage-card')].map(c=>[c.querySelector('h6')?.innerText, (c.querySelector('button')?.innerText||c.querySelector('.badge')?.innerText||'').trim()])""")
        cnt=pg.evaluate("()=>document.querySelector('.company-bar__footer .heading-6')?.innerText")
        typ=pg.evaluate("()=>document.querySelector('.company-bar__type')?.innerText")
        out[t]={"url":pg.url.split('?')[0],"cards":cards,"cnt":cnt,"type":typ}
        print(t,pg.url.split('?')[0],typ,cnt,[c[0][:12]+':'+c[1] for c in cards])
        if t=="Shops": pg.screenshot(path="s-sel-shops-direct.png",full_page=True)
        pg.close()
    b.close()
json.dump(out,open("types.json","w"),ensure_ascii=False,indent=1)
