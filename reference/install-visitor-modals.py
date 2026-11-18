from pathlib import Path
import importlib.util
import json
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('collector', ROOT / 'reference/collect_product.py')
collector = importlib.util.module_from_spec(spec)
spec.loader.exec_module(collector)
SOURCES = {
    'ar': Path('/home/ubuntu/console_outputs/exec_result_2026-11-18_13-13-28_807.txt'),
    'en': Path('/home/ubuntu/console_outputs/exec_result_2026-11-18_13-11-41_147.txt'),
}
mappings, failures = {}, []
for locale, capture_path in SOURCES.items():
    reference = ROOT / f'reference/source-flows/visitors/native-modals-{locale}.json'
    if capture_path.exists():
        source = json.loads(json.loads(capture_path.read_text()))
        reference.write_text(json.dumps(source, ensure_ascii=False, indent=2)+'\n')
    else:
        source = json.loads(reference.read_text())
    assert len(source['captures']) == 2 and '/visitors' in source['source']
    for item in source['captures']:
        soup = BeautifulSoup(item['html'], 'html.parser')
        for node in soup.select('script,iframe,object,embed,form'):
            node.decompose()
        for node in soup.find_all(True):
            for attr in list(node.attrs):
                if attr.lower().startswith('on'):
                    del node.attrs[attr]
            if node.has_attr('src') and node['src'].startswith('http'):
                node['src'] = collector.local_asset(node['src'], source['source'], mappings, failures)
            if node.name == 'a' and node.has_attr('href'):
                href = node['href']
                if href.lower().startswith(('javascript:', 'data:')):
                    del node.attrs['href']
                else:
                    if href.lower().endswith('.pdf'):
                        node['href'] = collector.local_asset(href, source['source'], mappings, failures)
                    node['target'] = '_blank'
                    node['rel'] = 'noopener noreferrer'
            if node.name == 'button':
                node['type'] = 'button'
        kind = 'health' if item['index'] == 0 else 'belongings'
        destination = ROOT / f'client/src/lib/source-ui/visitors-native-{kind}-{locale}.html'
        destination.write_text(str(soup).rstrip()+'\n')
        print(locale, kind, soup.select_one('.modal-content__title').get_text(strip=True))
print('ASSET_FAILURES', json.dumps(failures, ensure_ascii=False))
