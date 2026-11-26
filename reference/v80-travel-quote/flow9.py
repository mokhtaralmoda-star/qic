"""Drive the original QIC outbound SPA with every data-sending API mocked locally.
Only public read-only lookups (wordings, nationalities, relations, countries) reach QIC.
Dummy values only. Outputs: <tag>-<loc>.png/.html, css lists, api json."""
from playwright.sync_api import sync_playwright
import json, re, sys, os, urllib.parse as up

LOC = sys.argv[1] if len(sys.argv) > 1 else 'ar'
MODE = sys.argv[2] if len(sys.argv) > 2 else 'one'
OUT = f'/tmp/tr/cap9-{LOC}-{MODE}'
import time, copy
os.makedirs(OUT, exist_ok=True)
BLOCK = re.compile(r'google|doubleclick|callgear|openai|sentry|facebook|firebase|tiktok|snap|hotjar|clarity|bing|adjust|appsflyer')
q = json.load(open('/tmp/tr/quote-mock2.json'))
SAFE_GET = ('getcontacts', 'getqatarwordings', 'getformdata', 'getemaildomains', 'listcountries', 'findnationalities', 'getlists')
TRAVELLERS = []
log = []


def parse_multipart(body):
    out = {}
    for m in re.finditer(r'name="([^"]+)"\r\n\r\n(.*?)\r\n--', body or '', re.S):
        out[m.group(1)] = m.group(2)
    return out


with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1440, 'height': 900},
                        user_agent='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36')

    def route(r):
        u = r.request.url
        if BLOCK.search(u):
            return r.abort()
        if '/api/' in u:
            name = u.split('/api/v2/')[-1].split('?')[0]
            if r.request.method == 'GET' and any(name.startswith(s) for s in SAFE_GET):
                log.append('REAL GET ' + u[:160])
                resp = r.fetch()
                try:
                    safe = re.sub(r'[^a-z0-9]+', '_', u.split('/api/v2/')[-1])[:80]
                    open(f'{OUT}/api-{safe}.json', 'w').write(resp.text())
                except Exception:
                    pass
                return r.fulfill(response=resp)
            body = {"success": True, "errorMessage": ""}
            if name == 'getformdata':
                body = {"success": True, "errorMessage": "", "fields": {}}
            if name == 'gettraveltotalprice':
                pb = json.loads(r.request.post_data or '{}')
                n = 1 + len(TRAVELLERS)
                act = sum(1 for p_ in pb.get('personalAddons', []) for a_ in p_['addons'] if a_['isActive'])
                body = {"success": True, "errorMessage": "", "totalprice": 168 * n + 180 * act, "totalBonus": 0}
            if name == 'getpaymentoptions':
                body = {"success": True, "errorMessage": "", "list": [{"paymtType": "CC", "paymCond": ""}, {"paymtType": "DC", "paymCond": ""}]}
            if name == 'gettravelquote':
                body = copy.deepcopy(q)
                n = 1 + len(TRAVELLERS)
                for sc in body['schemes']:
                    sc['price'] = sc['price'] * n
                    for it in sc.get('ids', []):
                        it['value'] = it['value'] * n
                if 'fullquote=1' in u:
                    time.sleep(6)
            if name == 'savetraveller':
                f = parse_multipart(r.request.post_data)
                item = {k[0].lower() + k[1:]: v for k, v in f.items()}
                if not item.get('srNo') or item.get('srNo') == '0':
                    item['srNo'] = len(TRAVELLERS) + 1
                item.setdefault('relationName', 'ابن' if LOC == 'ar' else 'Son')
                TRAVELLERS.append(item)
                log.append('SAVE ' + json.dumps(item))
                body = {"success": True, "errorMessage": "", "srNo": item['srNo']}
            if name == 'gettravellers':
                body = {"success": True, "errorMessage": "", "list": TRAVELLERS}
            log.append('MOCK ' + r.request.method + ' ' + u[:300] + ' BODY ' + (r.request.post_data or '')[:600].replace('\r\n',' '))
            return r.fulfill(status=200, content_type='application/json', body=json.dumps(body))
        if re.search(r'\.(js|css)(\?|$)', u) and 'qic.online' in u:
            resp = r.fetch()
            fn = u.split('?')[0].rsplit('/',1)[-1]
            os.makedirs(f'{OUT}/assets', exist_ok=True)
            open(f'{OUT}/assets/{fn}','wb').write(resp.body())
            return r.fulfill(response=resp)
        return r.continue_()

    ctx.route('**/*', route)
    pg = ctx.new_page()
    pg.on('console', lambda m: log.append('CONSOLE '+m.type+' '+m.text[:500]) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: log.append('CONSOLE PAGEERR '+str(e)[:500]))

    def snap(tag, full=True):
        pg.screenshot(path=f'{OUT}/{tag}.png', full_page=full)
        open(f'{OUT}/{tag}.html', 'w').write(pg.content())
        css = pg.evaluate('''()=>[...document.querySelectorAll('link[rel=stylesheet],style')].map(e=>e.tagName=='LINK'?{href:e.href}:{text:e.textContent})''')
        json.dump(css, open(f'{OUT}/{tag}-css.json', 'w'))
        print('snap', tag, pg.url[:90])

    def fill(dt, val):
        loc = pg.locator(f'[data-test="{dt}"]')
        inp = loc.locator('input').first if loc.locator('input').count() else loc
        inp.click()
        pg.keyboard.type(val)
        pg.wait_for_timeout(400)

    NAME = 'جميع دول العالم' if LOC == 'ar' else 'All countries of the world'
    qs = up.urlencode({'destination': json.dumps([{'id': '999', 'name': NAME}], ensure_ascii=False),
                       'departureDate': '2026-12-20', 'returnDate': '2026-12-31', 'adultsCount': '1',
                       'childrenCount': '0', 'tripType': 'SINGLE'})
    NAME = 'جميع دول العالم' if LOC == 'ar' else 'All countries of the world'
    qs = up.urlencode({'destination': json.dumps([{'id': '999', 'name': NAME}], ensure_ascii=False),
                       'departureDate': '2026-12-20', 'returnDate': '2026-12-31', 'adultsCount': '1',
                       'childrenCount': '0', 'tripType': 'SINGLE'})
    pg.goto(f'https://qic.online/{LOC}/travel-insurance/outbound/contacts?' + qs, wait_until='load', timeout=60000)
    pg.wait_for_timeout(4000)
    pg.locator('[data-test="flow-contacts-email-input"]').fill('test@example.com')
    pg.locator('[data-test="flow-contacts-phone-input"]').click()
    pg.keyboard.type('33333333')
    pg.wait_for_timeout(1000)
    pg.get_by_role('button', name=re.compile('متابعة|Continue')).click()
    pg.wait_for_timeout(6000)
    pg.locator('[data-test="select-plan-worldwide-button"]').click()
    pg.wait_for_timeout(6000)
    for dt,val in [('policyholder-first-name-input','Test'),('policyholder-last-name-input','Sample')]:
        fill(dt,val)
    for dt, val in [('policyholder-birth-date-input', '01/01/1990'), ('policyholder-emirates-id-input', '28400000000'),
                    ('policyholder-qid-expiry-date-input', '01/01/2029'), ('policyholder-passport-number-input', 'X0000000')]:
        loc = pg.locator(f'[data-test="{dt}"] input').first
        loc.click(); pg.keyboard.press('Control+A'); pg.keyboard.press('Backspace'); pg.keyboard.type(val)
        pg.mouse.click(5, 5); pg.wait_for_timeout(300)
    fill('policyholder-nationality-input', 'قطر' if LOC == 'ar' else 'Qatar')
    pg.wait_for_timeout(2000)
    pg.locator('.ds-dropdown-option__inner').first.click()
    pg.wait_for_timeout(800)
    pg.mouse.click(5,5); pg.wait_for_timeout(500)
    pg.locator('[data-test="proceed-button"]').click()
    pg.wait_for_timeout(6000)
    if MODE == 'two':
        pg.locator('[data-test="add-traveler-button"]').click()
        pg.wait_for_timeout(3000)
        pg.locator('[data-test="relation-input-input"]').click()
        pg.wait_for_timeout(1200)
        pg.locator('.ds-dropdown-option__inner').nth(1).click()
        pg.wait_for_timeout(600)
        fill('first-name-input', 'Child')
        fill('last-name-input', 'Sample')
        fill('birth-date-traveler', '01/01/2015')
        pg.mouse.click(5, 5)
        fill('nationality-input-traveler', 'قطر' if LOC == 'ar' else 'Qatar')
        pg.wait_for_timeout(2000)
        pg.locator('.ds-dropdown-option__inner').first.click()
        pg.wait_for_timeout(600)
        fill('traveler-passport-number-input', 'Y0000000')
        pg.mouse.click(5, 5)
        pg.get_by_role('button', name=re.compile('^(إضافة|Add)$')).first.click()
        pg.wait_for_timeout(5000)
    snap('it-1')
    log.append('=== CLICK CONTINUE ON INSURED TRAVELERS')
    t0 = time.time()
    pg.locator('[data-test="proceed-button"]').click()
    for i in range(16):
        pg.wait_for_timeout(500)
        pg.screenshot(path=f'{OUT}/load-{i:02d}.png')
        if i in (1, 12):
            open(f'{OUT}/load-{i:02d}.html','w').write(pg.content())
        log.append(f'frame {i} {time.time()-t0:.2f} {pg.url[:120]}')
    pg.wait_for_selector('.quote-payment-qc', timeout=30000)
    log.append(f'quote at {time.time()-t0:.2f}')
    pg.wait_for_timeout(3000)
    snap('quote')
    snap('quote-view', full=False)
    pg.locator('[data-test="accordion-qc-header"]').first.click(); pg.wait_for_timeout(1200)
    snap('quote-open')
    pg.locator('[data-test="winter-sports-toggle-0"]').click(); pg.wait_for_timeout(2500)
    snap('quote-winter')
    pg.locator('label[data-test="payment-method-1"]').click(); pg.wait_for_timeout(800)
    snap('quote-dc')
    pg.evaluate("document.querySelector('#acceptCheck').click()"); pg.wait_for_timeout(800)
    snap('quote-terms-off')
    if pg.locator('#acceptCheck').is_checked():
        raise SystemExit('still checked; not clicking buy')
    pg.locator('[data-test="checkout-button"]').click(); pg.wait_for_timeout(1200)
    snap('quote-buy-error')
    log.append('URL AFTER BUY ' + pg.url[:80])
    pg.evaluate("document.querySelector('#acceptCheck').click()"); pg.wait_for_timeout(800)
    snap('quote-terms-on-again')
    pg.locator('[data-test="insured-travelers-edit"]').click(); pg.wait_for_timeout(3000)
    log.append('URL AFTER EDIT ' + pg.url[:80])
    snap('after-edit')
    b.close()
open(f'{OUT}/log.txt', 'w').write('\n'.join(log))
print('\n'.join(l[:400] for l in log if 'CONSOLE' in l or '===' in l or 'frame' in l))
