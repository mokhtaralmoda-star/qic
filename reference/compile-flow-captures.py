#!/usr/bin/env python3
"""Materialize observed public screens only. Never execute source application JS."""
import copy
import json
import re
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from bs4 import BeautifulSoup
import collect_product as collector

ROOT=collector.ROOT
REF=ROOT/'reference/flow-captures'
OUT=ROOT/'client/src/lib/original-flows'
META=REF/'compiled'
META.mkdir(parents=True,exist_ok=True)
observations=json.loads((REF/'observations.json').read_text())['items']
by_id={item['product_id']:item for item in observations}
PRODUCT_ROUTES={'car':'car-insurance','travel':'travel-insurance','life-health':'life-health-protection','accidents':'personal-accident-insurance','golf':'golf-insurance','school':'product/school-fees','hotels':'travel/hotels'}
# id, file, source URL, local route, state name, locales, entry
CASES=[
('car','02-ar-phone-gate.html','https://qic.online/ar/car-insurance/flow/phone','car-insurance/flow/phone','phone',['ar'],True),
('car','04-en-phone-gate.html','https://qic.online/en/car-insurance/flow/phone','car-insurance/flow/phone','phone',['en'],True),
('travel','07-arabic-contacts-gate.html','https://qic.online/ar/travel-insurance/outbound/contacts','travel-insurance/outbound/contacts','contacts',['ar'],True),
('travel','travel-contacts-en.html','https://qic.online/en/travel-insurance/outbound/contacts','travel-insurance/outbound/contacts','contacts',['en'],True),
('life-health','05-arabic-life-classic-validation.html','https://qic.online/ar/life-classic','life-classic','classic',['ar'],True),
('life-health','life-classic-en.html','https://qic.online/en/life-classic','life-classic','classic',['en'],True),
('accidents','ar_entry.html','https://qic.online/ar/personal-accident-insurance/user-name','personal-accident-insurance/user-name','user-name',['ar'],True),
('accidents','en_entry.html','https://qic.online/en/personal-accident-insurance/user-name','personal-accident-insurance/user-name','user-name',['en'],True),
('golf','quote_form_snapshot.html','https://www.qic-insured.com/Online/GolfInsurance.do','golf-insurance/flow','form',['ar','en'],True),
('school','02-about-school-en.html','https://school.qic.online/en/about','school-fees/about','about',['ar','en'],True),
('school','03-personal-details-empty-en.html','https://qic.online/en/school-fees/personal-details','school-fees/personal-details','personal-details',['ar','en'],False),
('hotels','03-ar-results.html','https://qic.online/ar/travel/hotels/qatar/doha?checkin_date=2026-11-20&checkout_date=2026-11-22&qty_adults=2&qty_children=0','travel/hotels/qatar/doha','results',['ar'],True),
('hotels','05-ar-availability.html','https://qic.online/ar/travel/hotels/qatar/doha/the-avenue-hotel-XN7C5ZuzpO0l?checkin_date=2026-11-20&checkout_date=2026-11-22&qty_adults=2&qty_children=0','travel/hotels/qatar/doha/the-avenue-hotel-XN7C5ZuzpO0l','hotel-details',['ar'],False),
('hotels','hotels-details-en.html','https://qic.online/en/travel/hotels/qatar/doha/the-avenue-hotel-XN7C5ZuzpO0l?checkin_date=2026-11-20&checkout_date=2026-11-22&qty_adults=2&qty_children=0','travel/hotels/qatar/doha/the-avenue-hotel-XN7C5ZuzpO0l','hotel-details',['en'],False),
]
original_local_asset=collector.local_asset
BLANK='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
def static_asset(url,base,mappings,failures):
    absolute=urljoin(base,url)
    if re.search(r'captcha|/api/|graphql|recaptcha|maps\.google|api\.mapbox',absolute,re.I):
        return BLANK
    return original_local_asset(url,base,mappings,failures)
collector.local_asset=static_asset


def compile_case(case,locale):
    id,filename,source,route,state,locales,entry=case
    marker=META/f'{id}-{state}-{locale}.json'
    if marker.exists():return json.loads(marker.read_text())
    original=next((REF/id).rglob(filename),None) or next((REF/'english-additions').rglob(filename))
    soup=BeautifulSoup(original.read_text(),'html.parser')
    if not soup.body:raise RuntimeError('No captured body')
    # Strip external CAPTCHA/security widgets and any residual hidden secrets.
    for bad in soup.select('script,noscript,iframe,object,embed,input[type="hidden"],.grecaptcha-badge'):
        bad.decompose()
    for img in soup.select('img[src]'):
        if re.search(r'captcha|/api/|graphql|recaptcha',img['src'],re.I):img['src']=BLANK
    temp=META/f'{id}-{state}-{locale}-input.html'
    temp.write_text(str(soup))
    page_id=f'{id}-flow-{state}'
    info=collector.collect(page_id,route,locale,main_selector='body',source_path=str(temp),source_url=source)
    document=BeautifulSoup(Path(info['html_path']).read_text(),'html.parser')
    if not any(k.startswith('data-v-') for node in document.find_all() for k in node.attrs):
        style_path=ROOT/'client/public/qic-pages'/f'{page_id}-{locale}.css'
        style_path.write_text(re.sub(r'\[data-v-[a-f0-9]+\]','',style_path.read_text()).rstrip()+'\n')
    main=document.find('main')
    main['data-product-id']=page_id
    main['data-original-flow-product']=id
    main['lang']='en' if id in ['school','golf'] else locale
    main['dir']='ltr' if id=='school' else ('rtl' if locale=='ar' else 'ltr')
    main['class']=list(dict.fromkeys(main.get('class',[])+(['rtl'] if main['dir']=='rtl' else [])))
    for nested in main.select('main'):
        nested.name='section'
    for node in main.select('[data-local-demo-form]'):
        node['data-original-flow-form']=''
    for input in main.select('input'):
        descriptor=' '.join(str(input.get(attr,'')) for attr in ['data-test','data-testid','id','name','autocomplete','type']).lower()
        is_phone=('phone' in descriptor or 'mobile' in descriptor or input.find_parent(class_='ds-base-phone-input'))
        if is_phone and input.get('type') not in ['checkbox','radio']:
            input['data-local-phone']=''
            input['type']='tel'
            input['placeholder']='+974 0000 0000'
            input['autocomplete']='off'
            input['data-private']='true'
            input['class']=[c for c in input.get('class',[]) if c!='ds-base-input__field--only-placeholder']
            wrap=input.find_parent(class_='ds-base-input')
            if wrap:
                wrap['data-client-phone']=''
                for loading in wrap.select('.ds-base-input__wrapper--loading-overlay'):
                    loading['class']=[c for c in loading.get('class',[]) if c!='ds-base-input__wrapper--loading-overlay']
        input.attrs.pop('value',None)
    # No source application event handler survives; only explicitly local transitions do.
    for button in main.select('button,input[type="submit"]'):
        text=button.get_text(' ',strip=True)
        test=' '.join([str(button.get('data-test','')),str(button.get('aria-label',''))])
        if re.search(r'language|locale',test,re.I) or text in ['العربية','English','ع','EN','AR']:
            button['data-original-flow-language']='ar' if locale=='en' else 'en'
        elif re.search(r'^(متابعة|عرض السعر|أكمل|Continue|Proceed|Check your price|Get Your Quote|Continue QAR|احجز|اختر|Select|Book)',text,re.I):
            button['data-original-flow-gate']=''
    for anchor in main.select('a[href]'):
        href=anchor['href']
        if 'school-fees/personal-details' in href:
            anchor['href']=f'/{locale}/school-fees/personal-details'
        if id=='hotels':
            parsed=urlsplit(href)
            if parsed.path.startswith(('/ar/travel/hotels/qatar/doha','/en/travel/hotels/qatar/doha')):
                # Only the observed selected hotel is cloned, never claim a complete live catalog.
                known='travel/hotels/qatar/doha/the-avenue-hotel-XN7C5ZuzpO0l'
                if known in parsed.path:anchor['href']=f'/{locale}/{known}'
        if anchor['href'].startswith(f'/{locale}/'):
            anchor.attrs.pop('target',None);anchor.attrs.pop('rel',None)
    # Keep source radio state/read-only presentation; no personal data is enabled here.
    outfile=OUT/id/f'{locale}-{state}.html'
    outfile.parent.mkdir(parents=True,exist_ok=True)
    outfile.write_text(str(main).strip()+'\n')
    staging_html=Path(info['html_path'])
    staging_html.unlink()
    if not any(staging_html.parent.iterdir()):staging_html.parent.rmdir()
    result={'productId':id,'locale':locale,'route':route,'entryRoute':PRODUCT_ROUTES[id]+'/flow','title':info['title'] or id,'htmlKey':f'{id}/{locale}-{state}.html','styleHref':f'/qic-pages/{page_id}-{locale}.css','sourceUrl':source,'blocker':('الشاشات التالية غير مكتملة دون مرجع إضافي؛ لا إرسال بيانات.' if locale=='ar' else 'Following screens are incomplete without additional reference; no data is sent.'),'entry':entry,'sourceFailures':info['failures']}
    marker.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print('Compiled',id,locale,state,'assets',len(info['assets']),'warnings',len(info['failures']),flush=True)
    return result

with ThreadPoolExecutor(max_workers=3) as pool:
    futures=[pool.submit(compile_case,case,locale) for case in CASES for locale in case[5]]
    captures=[]
    for future in as_completed(futures):
        try:captures.append(future.result())
        except Exception as error:print('CAPTURE ERROR',repr(error),flush=True)
captures.sort(key=lambda row:(row['productId'],row['locale'],not row['entry'],row['route']))
(ROOT/'client/src/lib/original-flow-pages.json').write_text(json.dumps({'captures':captures},ensure_ascii=False,indent=2)+'\n')
print('Prepared',len(captures),'observed public screens. Protected stages are NOT claimed complete.',flush=True)
