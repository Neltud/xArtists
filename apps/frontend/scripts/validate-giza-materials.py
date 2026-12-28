#!/usr/bin/env python3
"""Offline exact pixel validation (not a renderer)."""
from pathlib import Path
import hashlib,json,numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]/'public/game/heritage/giza/materials/original'
p=json.loads((ROOT/'provenance.json').read_text());report=[]
for m in p['profiles']:
 for f in m['files']:
  path=ROOT/f['file'];assert hashlib.sha256(path.read_bytes()).hexdigest()==f['sha256'];a=np.asarray(Image.open(path).convert('RGB')).astype(np.float32);assert a.shape==(f['size'],f['size'],3)
  # Edge discontinuity should behave like ordinary adjacent texels (periodic maps).
  seam=max(float(np.mean(abs(a[0]-a[-1]))),float(np.mean(abs(a[:,0]-a[:,-1]))));adj=max(float(np.mean(abs(np.diff(a,axis=0)))),float(np.mean(abs(np.diff(a,axis=1)))));assert seam<=adj*2+2,(f['file'],seam,adj)
  if f['channel']=='normal':
   v=a/127.5-1;length=np.linalg.norm(v,axis=-1);assert float(np.max(abs(length-1)))<.02;assert np.mean(v[...,2])>.42;assert np.std(v[...,0])>.01
  if f['channel']=='roughness':assert a.min()>150 and a.max()<256 and np.std(a)>1 and np.array_equal(a[...,0],a[...,1])
  if f['channel']=='color':assert np.std(a)>2 and np.mean(a)>100 and np.mean(a)<245
  report.append(dict(file=f['file'],size=f['size'],seam=round(seam,3),adjacent=round(adj,3),mean=round(float(a.mean()),3),std=round(float(a.std()),3),bytes=f['bytes']))
print(json.dumps({'status':'PASS','maps':report,'bytes':sum(x['bytes'] for x in report)},indent=2))
