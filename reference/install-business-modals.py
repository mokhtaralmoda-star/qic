from pathlib import Path
import importlib.util
import json
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('collector', ROOT / 'reference/collect_product.py')
collector = importlib.util.module_from_spec(spec)
spec.loader.exec_module(collector)
mappings, failures = {}, []
for locale in ('ar', 'en'):
    source = json.loads((ROOT / f'reference/source-flows/business/native-modal-{locale}.json').read_text())
    assert len(source['captures']) == 9
    for capture in source['captures']:
        soup = BeautifulSoup(capture['html'], 'html.parser')
        modal = soup.select_one('.ds-modal')
        for node in modal.select('script,iframe,object,embed'):
            node.decompose()
        for form in modal.select('form'):
            form.name = 'div'
            for attr in ('action','method','target','enctype'):
                form.attrs.pop(attr, None)
        for node in [modal, *modal.find_all(True)]:
            for name in list(node.attrs):
                if name.lower().startswith('on'):
                    del node.attrs[name]
            if node.has_attr('src') and node['src'].startswith('http'):
                node['src'] = collector.local_asset(node['src'], source['source'], mappings, failures)
            if node.name == 'a' and node.get('href', '').lower().endswith('.pdf'):
                node['href'] = collector.local_asset(node['href'], source['source'], mappings, failures)
                node['target'] = '_blank'
                node['rel'] = 'noopener noreferrer'
            if node.name == 'input':
                for name in ('value', 'name', 'form', 'formaction', 'formmethod'):
                    node.attrs.pop(name, None)
                node['disabled'] = ''
                node['autocomplete'] = 'off'
                if node.find_parent(class_='ds-base-phone-input'):
                    node['data-local-field'] = 'modal-phone'
                else:
                    wrapper = node.find_parent(class_='ds-base-input')
                    label = wrapper.select_one('.ds-base-input__label') if wrapper else None
                    text = label.get_text(' ', strip=True).lower() if label else ''
                    if 'name' in text or 'اسم' in text:
                        node['data-local-field'] = 'modal-company-name'
            if node.name == 'button':
                node['type'] = 'button'
                if 'contacts-form__btn' in node.get('class', []):
                    node['data-local-action'] = 'source-business-callback'
                    node.attrs.pop('disabled', None)
        path = ROOT / f'client/src/lib/source-ui/business-native-{locale}-{capture["index"]}.html'
        path.write_text(str(modal).rstrip()+'\n')
        print(locale, capture['index'], capture['title'])
if failures:
    raise RuntimeError(f'Failed public modal assets: {failures}')
