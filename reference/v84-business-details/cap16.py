import capbase
from capbase import start
start(2,addall=False,stub=True); pg=capbase.pg
T=lambda s:'[data-test="%s"]'%s
def out(n):
    open(f"chain/R-{n}.html","w").write(pg.inner_html("#app")); pg.screenshot(path=f"chain/R-{n}.png",full_page=True)
print(pg.url)
pg.fill(T("property-full-address-input"),"Test street 1"); pg.fill(T("property-building-age-input"),"5"); pg.fill(T("property-building-value-input"),"1000000"); pg.fill(T("property-furniture-equipment-value-input"),"20000")
pg.click(T("property-hazards-radio-no")); pg.click(T("property-cctv-radio-no")); pg.click(T("property-noc-radio-no")); pg.locator('[data-test="CheckboxQC-label"]').nth(0).click()
pg.click('button:has-text("Save property")'); pg.wait_for_timeout(1200)
pg.click(T("has-accidents-radio-no")); capbase.nxt()
pg.click(T("cybersecurity-key-measures-radio-yes")); pg.click(T("cybersecurity-problem-experience-radio-no"))
print(pg.url)
pg.locator('.company-bar__footer-action button').click(); pg.wait_for_timeout(500); out("spinner")
pg.wait_for_timeout(4000); print(pg.url); out("result")
pg.set_viewport_size({"width":390,"height":844}); pg.wait_for_timeout(800); pg.screenshot(path="chain/R-result-mobile.png",full_page=True)
print([ (l[1][:80]) for l in capbase.log if 'sentry' not in l[1]])
capbase.b.close()
