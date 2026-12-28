#!/usr/bin/env python3
"""CPU exact asset topology/metric validation, no graphics renderer."""
import os
os.environ.setdefault('OMP_NUM_THREADS','1');os.environ.setdefault('OPENBLAS_NUM_THREADS','1')
import sys,json,hashlib,struct
from pathlib import Path
import numpy as np
ROOT=Path(sys.argv[1]);p=json.loads((ROOT/'asset-provenance.json').read_text());result=[]
for m in p['models']:
 b=(ROOT/m['file']).read_bytes();assert hashlib.sha256(b).hexdigest()==m['sha256'];magic,version,n,k,*groups=struct.unpack_from('<8s6I',b);assert magic==b'XASPHX1\x00' and version==1 and k==3*m['triangles'] and n==m['vertices'] and sum(groups)==k and len(b)==32+n*32+k*2
 v=np.frombuffer(b,dtype='<f4',count=n*3,offset=32).reshape(-1,3);norm=np.frombuffer(b,dtype='<f4',count=n*3,offset=32+n*12).reshape(-1,3);uv=np.frombuffer(b,dtype='<f4',count=n*2,offset=32+n*24).reshape(-1,2);f=np.frombuffer(b,dtype='<u2',count=k,offset=32+n*32).reshape(-1,3).astype(np.int32)
 assert np.isfinite(v).all() and np.isfinite(norm).all() and np.isfinite(uv).all() and f.max()<n and np.max(np.abs(np.linalg.norm(norm,axis=1)-1))<.002
 # Weld UV seam duplicates by exact coordinate. Each closed surface edge has
 # incidence two and no boundary/non-manifold edge. Check face area and volume.
 w,inv=np.unique(v,axis=0,return_inverse=True);wf=inv[f];a=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);area=np.linalg.norm(a,axis=1);edges=np.sort(np.concatenate([wf[:,[0,1]],wf[:,[1,2]],wf[:,[2,0]]]),axis=1);_,c=np.unique(edges,axis=0,return_counts=True)
 bad=int(np.sum(c!=2));zero=int(np.sum(area<1e-10));volume=float(np.sum(np.einsum('ij,ij->i',v[f[:,0]],np.cross(v[f[:,1]],v[f[:,2]])))/6)
 assert bad==0,(m['id'],bad);assert zero==0,(m['id'],zero);assert volume>0
 bounds=np.ptp(v,axis=0);assert np.allclose(bounds,[72.55,20.22,19.1],atol=.002);back=(v[:,0]<6)&(v[:,0]>-33)&(v[:,1]>7)&(v[:,1]<15);assert abs(float(v[back,1].max())-12.38)<.003
 # Widest point must be on rear haunch rather than front paws or head.
 zmax=v[v[:,2].argmax()];zmin=v[v[:,2].argmin()];assert zmax[0]<-15 and zmin[0]<-15
 # A positive-length gap between forepaws above the model floor, not a hollow
 # chamber: at x>25, the centreline is empty above a negligible floor tolerance.
 assert not np.any((v[:,0]>25)&(abs(v[:,2])<1.6)&(v[:,1]>.05)),m['id']
 result.append({'id':m['id'],'triangles':len(f),'vertices':len(v),'weldedVertices':len(w),'surfaceEdges':len(c),'nonManifoldEdges':bad,'degenerateFaces':zero,'signedVolumeM3':round(volume,2),'dimensionsM':bounds.tolist(),'backMaxM':float(v[back,1].max()),'maxWidthRearX':[float(zmin[0]),float(zmax[0])],'groups':groups,'minDoubleArea':float(area.min())})
print(json.dumps({'status':'PASS','models':result},indent=2))
