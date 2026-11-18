#!/usr/bin/env python3
"""Materialize one public browser-rendered product capture with inert local UI."""
import argparse
from pathlib import Path
from collect_product import collect
from annotate_product import annotate

parser = argparse.ArgumentParser()
parser.add_argument('product')
parser.add_argument('route')
parser.add_argument('locale',choices=['ar','en'])
parser.add_argument('capture',type=Path)
args = parser.parse_args()
metadata = collect(args.product,args.route,args.locale,source_path=str(args.capture))
annotate(args.product,args.locale)
print('Rendered capture materialized:', args.product, args.locale, metadata['html_path'], 'asset failures:',len(metadata['failures']))
