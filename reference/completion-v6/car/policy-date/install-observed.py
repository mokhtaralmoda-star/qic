#!/usr/bin/env python3
"""Install actual sanitized observed policy-date DOM, never relabel a recovered shell."""
from pathlib import Path
from bs4 import BeautifulSoup, Comment

ROOT = Path(__file__).resolve().parents[4]
STYLE = ROOT / 'client/public/qic-pages'
TEMPLATES = ROOT / 'client/src/lib/original-flows/car'
POLICY_CSS = ROOT / 'reference/motor-public/assets/PolicyDatePage-BtMaF2ic.css'

def install(locale):
    source = ROOT / f'reference/car-observed/{locale}-policy-date.html'
    soup = BeautifulSoup(source.read_text(), 'html.parser')
    main = soup.new_tag('main', attrs={'lang':locale, 'dir':'rtl' if locale=='ar' else 'ltr', 'class':'rtl' if locale=='ar' else '', 'data-original-flow-product':'car', 'data-product-id':'car-flow-policy-date', 'data-source-provenance':'observed', 'data-source-observed':'true'})
    for child in list(soup.body.contents):
        if not isinstance(child, Comment):main.append(child.extract())
    for node in list(main.select('script,iframe,textarea,input,.toasts')):node.decompose()
    for form in main.select('form'):
        form.name='div'
        for key in ('action','method','enctype'):form.attrs.pop(key,None)
        form['data-original-flow-form']=''
    for node in main.find_all():
        for key in list(node.attrs):
            if key.lower().startswith('on'):del node.attrs[key]
    calendar=main.select_one('[data-test="calendar-datepicker"]')
    body=calendar.select_one('.dp__menu_inner') if calendar else None
    if not calendar or not body:raise ValueError('Actual observed calendar DOM required')
    body['data-local-calendar-body']='true'
    field=soup.new_tag('input', attrs={'name':'policyStartDate','type':'date','disabled':'','hidden':'','data-private':'true'})
    calendar.insert(0,field)
    description=main.select_one('.description-wrapper__text')
    if not description:raise ValueError('Source end-date description required')
    description.clear();description['data-source-conditional']='new-policy-end-date'
    proceed=main.select_one('.flow-card__controls button.ds-base-button')
    if not proceed:raise ValueError('Source full-width controls required')
    proceed['type']='button';proceed['data-local-action']='runtime-submit'
    logo=main.select_one('a[data-test="logo-link"]')
    if logo:logo['href']=f'/{locale}/car-insurance'
    back=main.select_one('.flow-widget__header-return')
    if back:back['data-original-flow-back']=f'/{locale}/car-insurance/flow/insured-info'
    (TEMPLATES/f'observed-{locale}-policy-date.html').write_text(str(main).rstrip()+'\n')
    core=(STYLE/f'car-observed-insured-company-{locale}.css').read_text()
    (STYLE/f'car-observed-policy-date-{locale}.css').write_text(core.rstrip()+'\n\n/* Explicit cached source PolicyDatePage CSS */\n'+POLICY_CSS.read_text().rstrip()+'\n')

for locale in ('ar','en'):install(locale)
print('Installed actual AR/EN observed DOM including native calendar/controls, no recovered shell or header language injection.')
