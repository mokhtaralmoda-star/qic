import json,sys,re
import capbase
from capbase import start
TYPE=int(sys.argv[1]); TAG=sys.argv[2]
start(TYPE); pg=capbase.pg
def name(): return pg.url.split('/coverage/')[-1].split('?')[0].strip('/')
def out(n,full=True):
    open(f"chain/{TAG}-{n}.html","w").write(pg.inner_html("#app")); pg.screenshot(path=f"chain/{TAG}-{n}.png",full_page=full)
def tooltips(n):
    res=[]
    for i,t in enumerate(pg.locator('#app .ds-tooltip').all()):
        try:
            t.scroll_into_view_if_needed(); t.hover(); pg.wait_for_timeout(500)
            c=pg.locator('.ds-tooltip__container').last
            res.append({"i":i,"label":t.evaluate("e=>{const r=e.closest('.ds-base-input'); const l=r&&r.querySelector('label'); return l?l.textContent:(e.closest('section,form,div')||e).textContent.slice(0,60)}"),
                        "html":c.evaluate("e=>e.outerHTML"),"text":c.inner_text(),"style":c.evaluate("e=>e.getAttribute('style')")})
            pg.mouse.move(5,5); pg.wait_for_timeout(200)
        except Exception as e: res.append({"i":i,"err":str(e)[:100]})
    json.dump(res,open(f"chain/{TAG}-{n}-tooltips.json","w"),indent=1,ensure_ascii=False)
def generic_fill():
    for _ in range(3):
        for inp in pg.locator('#app input[type=text]:not([readonly]), #app textarea').all():
            try:
                if inp.is_visible() and not inp.input_value(): inp.fill("1000")
            except Exception: pass
        for no in pg.locator('#app label.ds-base-radio-button:has-text("No")').all():
            try:
                if no.is_visible(): no.click(timeout=500)
            except Exception: pass
seen=[]
for i in range(20):
    n=name()
    if n in seen or n=="": break
    seen.append(n); print(i,n,flush=True)
    out(f"{i:02d}-{n}")
    if n=="result": break
    tooltips(f"{i:02d}-{n}")
    if TAG=="A":
        pg.locator('.company-bar__footer-action button').click(); pg.wait_for_timeout(1000); out(f"{i:02d}-{n}-errors")
        yes=pg.locator('[data-test="has-accidents-radio-yes"]')
        if yes.count():
            yes.first.click(); pg.wait_for_timeout(600); out(f"{i:02d}-{n}-yes")
            pg.locator('.company-bar__footer-action button').click(); pg.wait_for_timeout(1000); out(f"{i:02d}-{n}-yeserr")
        if n=="money-insurance":
            pg.locator('[data-test="money-insurance-safe-different-address-checkbox-0-label"]').click(); pg.wait_for_timeout(500); out(f"{i:02d}-{n}-diffaddr")
    if n=="property-all-risks":
        T=lambda s:'[data-test="%s"]'%s
        pg.fill(T("property-full-address-input"),"Test street 1"); pg.fill(T("property-building-age-input"),"5"); pg.fill(T("property-building-value-input"),"1000000"); pg.fill(T("property-furniture-equipment-value-input"),"20000")
        pg.click(T("property-hazards-radio-no")); pg.click(T("property-cctv-radio-no")); pg.click(T("property-noc-radio-no")); pg.locator('[data-test="CheckboxQC-label"]').nth(0).click()
        pg.click('button:has-text("Save property")'); pg.wait_for_timeout(1200)
        pg.click(T("has-accidents-radio-no"))
    else:
        generic_fill()
        if n=="money-insurance" and TAG=="A":
            # untick the diff-address checkbox if ticked
            cb=pg.locator('input[type=checkbox]:checked')
            if cb.count(): pg.locator('[data-test="money-insurance-safe-different-address-checkbox-0-label"]').click(); pg.wait_for_timeout(300)
            for inp in pg.locator('#app input[type=text]').all():
                try:
                    if inp.is_visible() and not inp.input_value(): inp.fill("1000")
                except Exception: pass
            out(f"{i:02d}-{n}-filled2")
            pg.click('button:has-text("Add safe")'); pg.wait_for_timeout(1000); out(f"{i:02d}-{n}-safeadded")
    pg.locator('.company-bar__footer-action button').click(); pg.wait_for_timeout(2000)
    if name()==n:
        out(f"{i:02d}-{n}-stuck"); print("STUCK",n,"retrying",flush=True)
        for inp in pg.locator('#app input[type=text]:not([readonly])').all():
            try:
                if inp.is_visible() and not inp.input_value(): inp.click(); pg.keyboard.type("12")
            except Exception: pass
        pg.locator('.company-bar__footer-action button').click(); pg.wait_for_timeout(2500)
        if name()==n: print("STUCK2",n,flush=True); break
print("POSTS",[ (l[1][:80],l[2][:200]) for l in capbase.log if 'sentry' not in l[1]],flush=True)
if TAG=="A":
    try:
        pg.goto("https://b2b.qic.online/en/bs-inquiry/coverage/result/",wait_until="commit",timeout=90000); pg.wait_for_timeout(5000); print("RESULT URL",pg.url,flush=True); out("99-result")
    except Exception as e: print("result fail",e)
capbase.b.close()
