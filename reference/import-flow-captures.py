#!/usr/bin/env python3
"""Import only public, script-free observation archives from isolated workers."""
import io
import json
import zipfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import requests

ROOT=Path(__file__).resolve().parents[1]
DEST=ROOT/'reference/flow-captures'
DEST.mkdir(parents=True,exist_ok=True)
manifest=DEST/'observations.json'
if manifest.exists():result=json.loads(manifest.read_text())
else:
    raw=Path('/home/ubuntu/.manus-jobs/fa9a56cee453/output.txt').read_text()
    result,_=json.JSONDecoder().raw_decode(raw)
ids=['car','visitors','travel','hotels','life-health','home','accidents','boat','golf','business','school','retirement','education','bills','gadget']
assert len(result['items'])==len(ids)
for id,item in zip(ids,result['items']):item['product_id']=id
(DEST/'observations.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')

def transfer(item):
    id=item['product_id'];url=item.get('artifact_url')
    if not url:return {'id':id,'status':'missing archive'}
    target=DEST/id
    if not (target/'IMPORTED').exists():
        response=requests.get(url,timeout=60);response.raise_for_status()
        with zipfile.ZipFile(io.BytesIO(response.content)) as archive:
            for member in archive.infolist():
                candidate=Path(member.filename)
                if candidate.is_absolute() or '..' in candidate.parts:
                    raise RuntimeError('Unsafe archive path')
                if member.is_dir():continue
                if candidate.suffix.lower() not in ['.html','.json','.png','.webp','.jpg','.jpeg','.txt','.md','.css','.svg']:continue
                if member.file_size>35*1024*1024:raise RuntimeError('Unexpected capture size')
                out=target/candidate;out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(archive.read(member))
        (target/'IMPORTED').write_text('Public reference captures imported.\n')
    manifests=list(target.rglob('manifest.json'))
    return {'id':id,'html_files':[str(x.relative_to(target)) for x in target.rglob('*.html')],'manifest':str(manifests[0].relative_to(target)) if manifests else None,'manifest_keys':list(json.loads(manifests[0].read_text())) if manifests else []}

with ThreadPoolExecutor(max_workers=4) as pool:
    tasks={pool.submit(transfer,item):item['product_id'] for item in result['items']}
    for future in as_completed(tasks):
        try:print(json.dumps(future.result(),ensure_ascii=False),flush=True)
        except Exception as error:print(json.dumps({'id':tasks[future],'error':str(error)}),flush=True)
