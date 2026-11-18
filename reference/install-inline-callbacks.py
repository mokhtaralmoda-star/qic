from pathlib import Path
import importlib.util
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('collector', ROOT / 'reference/collect_product.py')
collector = importlib.util.module_from_spec(spec)
spec.loader.exec_module(collector)
mappings, failures = {}, []

for product in ('gadget', 'bills'):
    for locale in ('ar', 'en'):
        path = ROOT / f'client/src/lib/products/{product}/{locale}.html'
        source = ROOT / f'client/src/lib/source-ui/{product}-callback-form-{locale}.html'
        page = BeautifulSoup(path.read_text(), 'html.parser')
        fragment = BeautifulSoup(source.read_text(), 'html.parser')
        form = fragment.select_one('.form-wrapper_gadget' if product == 'gadget' else '.form-car')
        slot = page.select_one('#hero-form')
        if not form or not slot:
            raise RuntimeError(f'Missing original source form or hero slot: {product}/{locale}')
        for node in form.select('script, iframe, object, embed'):
            node.decompose()
        for node in [form, *form.find_all(True)]:
            for name in list(node.attrs):
                if name.lower().startswith('on'):
                    del node.attrs[name]
            if product == 'gadget':
                node['data-v-44710f05'] = ''
            if node.name == 'form':
                node.name = 'div'
                for name in ('action', 'method', 'target'):
                    node.attrs.pop(name, None)
            if node.name == 'input':
                node.attrs.pop('value', None)
                node['disabled'] = ''
                node['aria-disabled'] = 'true'
            if node.name == 'button' and node.get('data-local-action') in ('source-callback-preview', 'callback-preview'):
                node.attrs.pop('disabled', None)
                node['type'] = 'button'
                node['data-local-action'] = 'source-callback-preview'
            for attr in ('src', 'poster'):
                value = node.get(attr, '')
                if value.startswith('http'):
                    local = collector.local_asset(value, 'https://qic.online/', mappings, failures)
                    if not local or local.startswith('http'):
                        raise RuntimeError(f'Could not materialize {value}')
                    node[attr] = local
        for selector, hook in [('.ds-base-input', 'data-v-aef2441b'), ('.ds-base-phone-input', 'data-v-67421d45'), ('.ds-base-button', 'data-v-94fa2a1c')]:
            for component in form.select(selector):
                for node in [component, *component.find_all(True)]:
                    node[hook] = ''
        slot.clear()
        wrapper = page.new_tag('div', attrs={'class': 'main__form-wrapper', 'id': 'main-form'})
        hero = slot.find_parent(class_='hero-block')
        for owner in (hero, slot):
            if owner:
                for name, value in owner.attrs.items():
                    if name.startswith('data-v-'):
                        wrapper[name] = value
        wrapper.append(form)
        slot.append(wrapper)
        path.write_text(str(page).rstrip() + '\n')
        print(f'{product}/{locale}: original inline form installed')

for pattern in ('gadget-callback-*.html', 'bills-callback-*.html'):
    for path in (ROOT / 'client/src/lib/source-ui').glob(pattern):
        fragment = BeautifulSoup(path.read_text(), 'html.parser')
        for node in fragment.select('img[src]'):
            if node['src'].startswith('http'):
                node['src'] = collector.local_asset(node['src'], 'https://qic.online/', mappings, failures)
        path.write_text(str(fragment).rstrip() + '\n')
if failures:
    raise RuntimeError(f'Unresolved source assets: {failures}')
