"""Collect manufacturer page titles as leads. Never infer authorization from product pages."""
import concurrent.futures, urllib.request, re, html, json, datetime, hashlib
from pathlib import Path
models=['mini-2','mini-2-se','mini-3','mini-3-pro','mini-4k','mini-4-pro','air-2s','air-3','air-3s','mavic-2','mavic-3','mavic-3-classic','mavic-3-pro','mavic-3-enterprise','avata','avata-2','neo','fpv','phantom-4-pro-v2']
def collect(slug):
 url=f'https://www.dji.com/{slug}/specs'
 try:
  req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'})
  with urllib.request.urlopen(req,timeout=25) as r: data=r.read(2000000); final=r.url
  title=re.search(r'<title[^>]*>(.*?)</title>',data.decode('utf-8','replace'),re.I|re.S)
  title=html.unescape(re.sub(r'\s+',' ',title.group(1))).strip() if title else ''
  if len(data)<10000 or slug.replace('-','') not in re.sub(r'[^a-z0-9]','',title.lower()): return None
  return dict(id=slug,manufacturer='DJI',name=title.split(' - ')[0].split(' | ')[0],source=final,sourceTitle=title,retrievedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),contentHash=hashlib.sha256(data).hexdigest(),authorization='Unknown',variant=None)
 except Exception as e: print(slug,str(e));return None
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool: rows=[x for x in pool.map(collect,models) if x]
Path('data/drone-models/dji.json').write_text(json.dumps(rows,indent=2)+'\n')
print('Collected',len(rows))
