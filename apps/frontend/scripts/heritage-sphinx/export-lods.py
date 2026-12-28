#!/usr/bin/env python3
"""Blender CPU-only decimation + metric correction, no image render.
Run blender -b --factory-startup --threads 1 --python this-file -- output-dir
Raw positions are x east,y height,z south. Blender coordinates are deliberately
left in the same model frame (axis convention declared in asset metadata).
"""
import bpy,sys,struct,json,hashlib,math
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parent;OUT=Path(sys.argv[sys.argv.index('--')+1]);OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
raw=np.load(ROOT/'sphinx-raw.npz');V=raw['vertices'];F=raw['faces'];mesh=bpy.data.meshes.new('Original measured-constraint sculpt raw');mesh.from_pydata(V.tolist(),[],F.tolist());mesh.update();obj=bpy.data.objects.new('Original Sphinx implicit surface (not scan)',mesh);bpy.context.collection.objects.link(obj)
for p in mesh.polygons:p.use_smooth=True
obj.hide_render=True;obj.hide_set(True)
L=72.55;H=20.22;W=19.10;BACK=12.38;report=[]
def correct(verts):
 a=np.array([v.co[:] for v in verts],np.float64);lo=a.min(0);hi=a.max(0);a[:,0]=(a[:,0]-(lo[0]+hi[0])/2)*L/(hi[0]-lo[0]);a[:,1]=(a[:,1]-lo[1])*H/(hi[1]-lo[1]);a[:,2]=(a[:,2]-(lo[2]+hi[2])/2)*W/(hi[2]-lo[2]);mask=(a[:,0]<6)&(a[:,0]>-33)&(a[:,1]>7)&(a[:,1]<15);cur=float(a[mask,1].max());f=BACK/cur;t=np.clip((15-a[:,1])/2,0,1)*np.clip((10-a[:,0])/4,0,1);a[:,1]*=1+(f-1)*t
 # Preserve head overall published width/depth approximately; only head region
 # participates, blended smoothly into neck. No exact facial reconstruction.
 hmask=(a[:,1]>=14.34)&(a[:,0]>6);head=a[hmask];hlo=head.min(0);hhi=head.max(0);cx=(hlo[0]+hhi[0])/2;cz=(hlo[2]+hhi[2])/2;blend=np.clip((a[:,1]-12.5)/(14.34-12.5),0,1)*np.clip((a[:,0]-5)/2,0,1);a[:,0]+=(a[:,0]-cx)*(9.78/(hhi[0]-hlo[0])-1)*blend;a[:,2]+=(a[:,2]-cz)*(10.30/(hhi[2]-hlo[2])-1)*blend
 for i,v in enumerate(verts):v.co=a[i]
 return a

def export(name,target):
 o=obj.copy();o.data=obj.data.copy();o.name='Sphinx '+name+' original interpreted LOD';bpy.context.collection.objects.link(o);o.hide_set(False);o.hide_render=True;bpy.context.view_layer.objects.active=o;o.select_set(True)
 mod=o.modifiers.new('Bounded geometry reduction','DECIMATE');mod.ratio=min(1.,target/len(o.data.polygons));bpy.ops.object.modifier_apply(modifier=mod.name);bpy.ops.object.select_all(action='DESELECT');m=o.data;a=correct(m.vertices);m.update();m.calc_loop_triangles()
 positions=[];normals=[];uv=[];indices=[[],[],[]];cache={};groups=[0,0,0];
 for tri in m.loop_triangles:
  # Material regions are illustrative geological/repair bands, not a measured
  # block inventory. Head is darker patina; lower surviving casing is subtle.
  co=np.array([m.vertices[i].co[:] for i in tri.vertices]);centre=co.mean(0);zone=1 if centre[1]>=13.75 and centre[0]>7 else 2 if centre[1]<2.9 and (abs(centre[2])>2 or centre[0]>18) else 0;repeat=2.4 if zone==2 else 3.
  normal=np.array(tri.normal[:]);axis=int(np.argmax(np.abs(normal)));sign=1 if normal[axis]>=0 else -1
  for i in tri.vertices:
   key=(i,zone,axis,sign);n=cache.get(key)
   if n is None:
    n=len(positions)//3;cache[key]=n;x,y,z=m.vertices[i].co;nx,ny,nz=m.vertices[i].normal;positions.extend((x,y,z));normals.extend((nx,ny,nz));coords=(z*sign,y) if axis==0 else (x,z*sign) if axis==1 else (-x*sign,y);uv.extend((coords[0]/repeat,coords[1]/repeat))
   indices[zone].append(n)
  groups[zone]+=3
 assert len(positions)//3<65536
 flat=np.asarray(sum(indices,[]),dtype='<u2');header=struct.pack('<8s6I',b'XASPHX1\x00',1,len(positions)//3,len(flat),*groups);blob=header+np.asarray(positions,dtype='<f4').tobytes()+np.asarray(normals,dtype='<f4').tobytes()+np.asarray(uv,dtype='<f4').tobytes()+flat.tobytes();file=OUT/f'sphinx-{name}.bin';file.write_bytes(blob)
 back=(a[:,0]<6)&(a[:,0]>-33)&(a[:,1]>7)&(a[:,1]<15);head=(a[:,1]>=14.34)&(a[:,0]>6);h=a[head];a0=a.min(0);a1=a.max(0);extreme=a[np.argmax(a[:,2])];report.append(dict(id=name,file=file.name,sha256=hashlib.sha256(blob).hexdigest(),bytes=len(blob),vertices=len(positions)//3,weldedVertices=len(m.vertices),triangles=len(flat)//3,groups=[x//3 for x in groups],bounds=[a0.tolist(),a1.tolist()],dimensions=(a1-a0).tolist(),headBounds=(h.max(0)-h.min(0)).tolist(),backMax=float(a[back,1].max()),maximumWidthPosition=extreme.tolist()))
 o.hide_set(True);print('export',name,report[-1],flush=True)
for n,t in [('hd',54000),('mobile',16000),('far',5500)]:export(n,t)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'sphinx-source.blend'))
(OUT/'asset-provenance.json').write_text(json.dumps({'version':1,'origin':'Original xArtists interpreted metric-constrained sculpt from public numeric measurements; not a scan, not exact field reconstruction; no third-party geometry or textures imported.','axis':'X east, Y elevation, Z south','baseAnchor':[309.62,25.52,429.71],'source':'source-constraints.json / Lehner 1991 chapter 5, 1992 pp58–59','models':report},indent=2)+'\n')
