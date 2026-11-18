#!/usr/bin/env python3
"""Collect public QIC informational page markup/styles, never source application JS.

Imported by one independent item agent per product. All writes are namespaced by
product except URL-hashed immutable assets. No forms submit and no inputs accept
personal data in the resulting presentation markup.
"""
from __future__ import annotations
import hashlib
import json
import os
import re
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from types import SimpleNamespace
from urllib.parse import urljoin, urlsplit

import requests
from bs4 import BeautifulSoup, Comment

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'client/public'
ASSETS = PUBLIC / 'qic-product-assets'
CSS_ROOT = PUBLIC / 'qic-pages'
SOURCE_ROOT = ROOT / 'reference/products'
HTML_ROOT = ROOT / 'client/src/lib/products'
KNOWN = json.loads((ROOT/'reference/original-asset-map.json').read_text())['assets']
URL_RE = re.compile(r'url\(\s*([\"\']?)(.*?)\1\s*\)', re.I)
HTTP_HEADERS = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36'}


def request(url: str) -> requests.Response:
    response = requests.get(url, headers=HTTP_HEADERS, timeout=35)
    response.raise_for_status()
    return response


def local_asset(url: str, base: str, mappings: dict, failures: list) -> str:
    if not url or url.startswith(('data:', 'blob:', '#')):
        return url
    absolute = urljoin(base, url)
    if absolute in KNOWN and (PUBLIC / KNOWN[absolute].lstrip('/')).is_file():
        mappings[absolute] = KNOWN[absolute]
        return KNOWN[absolute]
    if absolute in mappings:
        return mappings[absolute]
    ext = Path(urlsplit(absolute).path).suffix.lower()
    if not re.fullmatch(r'\.[a-z0-9]{1,8}', ext):
        ext = '.asset'
    name = hashlib.sha256(absolute.encode()).hexdigest()[:20] + ext
    target = ASSETS / name
    local = '/qic-product-assets/' + name
    try:
        ASSETS.mkdir(parents=True, exist_ok=True)
        if not target.is_file():
            content = request(absolute).content
            fd, tmp = tempfile.mkstemp(prefix=name+'.', dir=ASSETS)
            with os.fdopen(fd, 'wb') as f:
                f.write(content)
            os.replace(tmp, target)
        mappings[absolute] = local
        return local
    except Exception as exc:
        failures.append({'url': absolute, 'error': str(exc)})
        return absolute


def rewrite_css(text: str, base: str, mappings: dict, failures: list) -> str:
    text = re.sub(r'/\*[#@]\s*sourceMappingURL=.*?\*/', '', text, flags=re.S)
    return URL_RE.sub(lambda m: 'url("' + local_asset(m.group(2), base, mappings, failures) + '")', text)


def collect(page_id: str, route: str, locale: str, main_selector: str = 'main', source_path: str | None = None, source_url: str | None = None) -> dict:
    url = source_url or f'https://qic.online/{locale}/{route.lstrip("/")}'
    response = request(url) if source_path is None else SimpleNamespace(text=Path(source_path).read_text(), url=url)
    source = response.text
    work = SOURCE_ROOT / page_id
    work.mkdir(parents=True, exist_ok=True)
    (work/f'{locale}-source.html').write_text(source)
    soup = BeautifulSoup(source, 'html5lib')
    main = soup.select_one(main_selector)
    if main is None:
        raise RuntimeError('No rendered main element: inspect this product individually; do not fabricate it.')
    if main.name != 'main':
        main.name = 'main'
        main.attrs.pop('id', None)
    mappings, failures = {}, []
    css_blocks = []
    for style in soup.select('style'):
        if style.string:
            css_blocks.append(rewrite_css(style.string, response.url, mappings, failures))
    css_urls = list(dict.fromkeys(urljoin(response.url, e['href']) for e in soup.select('link[rel="stylesheet"][href]')))
    def sheet(css_url):
        try:
            text = request(css_url).text
            if text.lstrip().startswith('{"name":"ServerPlaceholder"'):
                return '/* Non-CSS server-render placeholder omitted. */'
            return rewrite_css(text, css_url, mappings, failures)
        except Exception as exc:
            failures.append({'url': css_url, 'error': str(exc)})
            return ''
    with ThreadPoolExecutor(max_workers=4) as pool:
        css_blocks.extend(pool.map(sheet, css_urls))
    for bad in list(main.select('script,style,iframe,object,embed,noscript,link,meta')):
        bad.decompose()
    for form in main.select('form'):
        form.name = 'div'
        for attr in ('action', 'method', 'enctype', 'onsubmit'):
            form.attrs.pop(attr, None)
        form['data-local-demo-form'] = ''
    for control in main.select('input,textarea,select,button'):
        for attr in ('name', 'formaction', 'formmethod', 'autocomplete', 'value'):
            control.attrs.pop(attr, None)
        if control.name != 'button':
            control['disabled'] = ''
            control['aria-disabled'] = 'true'
        else:
            control['type'] = 'button'
    for node in list(main.find_all(string=lambda x: isinstance(x, Comment))):
        node.extract()
    for element in main.find_all(True):
        if element.has_attr('class'):
            element['class'] = [value for value in element['class'] if value not in {'main__hero--pending', 'main__wrapper--pending'}]
        for attr in list(element.attrs):
            if attr.lower().startswith(('on', 'data-manus')):
                del element.attrs[attr]
        if element.has_attr('style'):
            element['style'] = rewrite_css(element['style'], response.url, mappings, failures)
        for attr in ('src', 'poster'):
            if element.has_attr(attr):
                element[attr] = local_asset(element[attr], response.url, mappings, failures)
        if element.has_attr('srcset') and not element['srcset'].startswith('data:'):
            parts = []
            for entry in element['srcset'].split(','):
                tokens = entry.strip().split()
                if tokens:
                    parts.append(' '.join([local_asset(tokens[0], response.url, mappings, failures), *tokens[1:]]))
            element['srcset'] = ', '.join(parts)
        if element.name == 'img':
            element['loading'] = 'eager'
            element['draggable'] = 'false'
        if element.name == 'a' and element.has_attr('href'):
            href = element['href']
            if href.startswith('javascript:'):
                del element['href']
            elif not href.startswith(('#','tel:','mailto:','data:')):
                element['href'] = urljoin(response.url, href)
                element['target'] = '_blank'
                element['rel'] = ['noopener','noreferrer']
    out = HTML_ROOT / page_id
    out.mkdir(parents=True, exist_ok=True)
    html_path = out / f'{locale}.html'
    html_path.write_text(str(main).strip()+'\n')
    CSS_ROOT.mkdir(parents=True, exist_ok=True)
    css_path = CSS_ROOT / f'{page_id}-{locale}.css'
    css_path.write_text('\n'.join(css_blocks).strip()+'\n')
    title = soup.title.get_text(' ',strip=True) if soup.title else ''
    data = {'id':page_id,'route':route,'locale':locale,'source_url':response.url,'title':title,
            'headings':[x.get_text(' ',strip=True) for x in main.select('h1,h2,h3')],
            'text_length':len(main.get_text(' ',strip=True)), 'html_path':str(html_path),
            'css_path':str(css_path),'assets':mappings,'failures':failures}
    (work/f'{locale}-metadata.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    return data
