#!/usr/bin/env python3
import json
from bs4 import BeautifulSoup, Comment
from collect_product import ROOT, local_asset

for artifact in sorted((ROOT/'reference/product-tabs').glob('*.json')):
    data=json.loads(artifact.read_text())
    product,locale=data['product'],data['locale']
    base=f'https://qic.online/{locale}/'
    path=ROOT/f'client/src/lib/products/{product}/{locale}.html'
    soup=BeautifulSoup(path.read_text(),'html.parser')
    first=soup.select_one(data['buttons'][0])
    section=first.find_parent('section')
    wrapper=data.get('wrapper','.landing-includes__wrapper')
    old_panels=list(section.select(wrapper))
    assert old_panels
    placeholder=soup.new_tag('span')
    old_panels[0].insert_before(placeholder)
    for old in old_panels:
        old.decompose()
    mappings,failures={},[]
    for index,html in enumerate(data['panels']):
        fragment=BeautifulSoup(html,'html.parser')
        panel=fragment.select_one(wrapper)
        for comment in list(panel.find_all(string=lambda x:isinstance(x,Comment))):
            comment.extract()
        for node in panel.find_all(True):
            for attr in list(node.attrs):
                if attr.lower().startswith(('on','data-manus')):
                    del node[attr]
            if node.has_attr('src'):
                node['src']=local_asset(node['src'],base,mappings,failures)
        panel['role']='tabpanel'
        placeholder.insert_before(panel)
        button=section.select_one(data['buttons'][index])
        button['data-local-action']='tab'
        button['data-local-panel']=panel['id']
        button['role']='tab'
        button['aria-controls']=panel['id']
        button['aria-selected']='true' if index==0 else 'false'
        button['tabindex']='0' if index==0 else '-1'
    placeholder.decompose()
    if failures:
        raise RuntimeError(failures)
    path.write_text(str(soup).strip()+'\n')
    print('Applied exact coverage panels:',product,locale,flush=True)
