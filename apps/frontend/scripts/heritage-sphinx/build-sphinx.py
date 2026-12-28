#!/usr/bin/env python3
"""Original interpreted Great Sphinx sculpt, constrained by published numeric facts.
No external mesh, texture, drawing, scan, or exact surface recovery. X east, Y up,
Z south. Parametric stone masses combined as a smooth implicit surface then
indexed by deterministic marching tetrahedra. CPU-only, no renderer.
"""
import os
os.environ.setdefault('OMP_NUM_THREADS','1');os.environ.setdefault('OPENBLAS_NUM_THREADS','1');os.environ.setdefault('MKL_NUM_THREADS','1')
import math,json,sys
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator
ROOT=Path(__file__).resolve().parent
# The author-chosen station locations and surface contour are approximations.
L=72.55; H=20.22; W=19.10; BACK=12.38; HALF=L/2

def smoothmin(a,b,k):
 h=np.maximum(k-np.abs(a-b),0)/k
 return np.minimum(a,b)-h*h*k*.25

def ellipsoid(x,y,z,c,r,p=2.):
 return ((np.abs((x-c[0])/r[0])**p+np.abs((y-c[1])/r[1])**p+np.abs((z-c[2])/r[2])**p)**(1/p)-1)*min(r)

def interp(xs,ys,x):return PchipInterpolator(xs,ys,extrapolate=False)(np.clip(x,xs[0],xs[-1])).astype(np.float32)

def loft(x,y,z,stations,erosion=0.):
 # stations: x, upper contour, base halfwidth, top halfwidth, transverse centre.
 a=np.asarray(stations,dtype=np.float32);top=interp(a[:,0],a[:,1],x);base=interp(a[:,0],a[:,2],x);crown=interp(a[:,0],a[:,3],x);centre=interp(a[:,0],a[:,4],x)
 t=np.clip(y/np.maximum(top,.15),0,1);side=crown+(base-crown)*np.sqrt(np.maximum(0,1-t**2.25))
 if erosion:side=side+erosion*(.55*np.sin(y*5.7+.23*np.sin(x*.48))+.30*np.sin(x*.61+y*2.7+z*.37)+.15*np.sin(x*2.3+y*3.1))*np.sin(np.pi*t)
 # Sculpted rather than mathematically exact bedrock cross sections; hard floor
 # and bounded ends. Smooth transition of sloping sides into flattened back.
 return np.maximum.reduce(np.broadcast_arrays(np.abs(z-centre)-side,y-top,-y-.04,a[0,0]-x,x-a[-1,0])).astype(np.float32)

def segment(x,y,z,a,b,r1,r2):
 ax,ay,az=a;vx,vy,vz=np.asarray(b)-a;den=vx*vx+vy*vy+vz*vz;t=np.clip(((x-ax)*vx+(y-ay)*vy+(z-az)*vz)/den,0,1);r=r1+(r2-r1)*t
 return np.sqrt((x-ax-t*vx)**2+(y-ay-t*vy)**2+(z-az-t*vz)**2)-r

def field(x,y,z):
 # Rear haunches, long low trunk, narrow waist, broad stable shoulders.
 body=loft(x,y,z,[(-35.6,2.1,2.1,0,0),(-34.2,6.6,6.9,1.9,0),(-31.0,10.7,9.25,3.8,0),(-27.2,12.38,9.50,4.25,0),(-21.0,12.28,8.5,4.0,0),(-15.0,11.98,5.2,1.8,0),(-10.0,12.10,5.0,1.8,0),(-3.0,12.18,6.35,3.2,0),(5.0,12.30,6.55,4.75,0),(10.2,12.28,6.35,4.1,0),(14.6,11.5,6.35,3.3,0),(18.65,7.6,6.2,2.0,0),(19.25,2.2,4.6,.8,0)],.23)
 # Tucked hind limbs and rear paws, integrated into the stone core.
 for side in (-1,1):
  body=smoothmin(body,ellipsoid(x,y,z,(-27.2,3.85,side*5.0),(7.7,3.9,4.20),2.1),.7)
  body=smoothmin(body,ellipsoid(x,y,z,(-19.1,1.1,side*6.9),(5.1,1.38,2.35),2.5),.55)
 # Paired forward paws, long and almost level, restrained asymmetry (south tip
 # extends .26m). Cross sections are not recovered survey drawings.
 for side in (-1,1):
  end=HALF-(.26 if side<0 else 0)
  paw=loft(x,y,z,[(13.5,3.3,2.75,1.9,side*5.65),(18.65,3.5,2.87,2.12,side*6.35),(24.4,3.05,2.82,2.02,side*5.95),(30.0,2.9,2.77,1.85,side*5.55),(end-1.6,2.40,2.675,1.8,side*5.38),(end-.42,2.34,2.40,1.7,side*5.32),(end,1.9,1.8,1.25,side*5.31)],.06)
  # Three shallow hints of four toes near the exposed terminal face, not exact
  # carvings. They end on the rounded upper paw rather than cutting a passage.
  for off in (-1.30,0,1.30):
   groove=ellipsoid(x,y,z,(end-.25,2.16,side*5.31+off),(.95,.50,.105),2.)
   paw=np.maximum(paw,-groove)
  body=smoothmin(body,paw,.55)
 # Tail lies against the south/right haunch, not free in space.
 tailpoints=[(-29.2,1.45,7.7),(-32.8,1.5,7.1),(-34.5,1.5,5.6),(-35.05,1.3,3.65),(-35.0,1.1,1.5),(-34.4,1.0,.0)]
 tail=segment(x,y,z,tailpoints[0],tailpoints[1],1.0,1.12)
 for i in range(1,len(tailpoints)-1):tail=np.minimum(tail,segment(x,y,z,tailpoints[i],tailpoints[i+1],1.10,max(.68,1.1-i*.10)))
 body=smoothmin(body,tail,.38)
 # Neck integrated into front shoulders. The head is small relative to the
 # lion body; its absolute placement is authored because the local grid was
 # not digitized. Surviving head/headdress dimensions constrain overall shape.
 neck=ellipsoid(x,y,z,(12.7,12.45,0),(3.75,3.15,3.65),2.3);body=smoothmin(body,neck,.62)
 # Nemes envelope: broad two side planes, flatter crown, rear drape. Main
 # head block smaller than the headdress; present damaged form, no restored nose.
 head=ellipsoid(x,y,z,(13.7,17.05,0),(4.33,2.70,3.38),2.65)
 head=np.maximum(head,y-19.85);head=np.maximum(head,14.34-y)
 for side in (-1,1):
  # Wide side panels taper from headdress crown to lower triangular outline.
  panel=ellipsoid(x,y,z,(12.6,16.75,side*3.03),(3.32,2.38,2.12),2.35)
  # Subtle pleat geometry, directional, locally interrupted by erosion.
  pleat=.055*np.sin((x-9.)*8.0+.45*np.sin(y*2.0))
  panel=panel+pleat*np.clip((np.abs(z)-3.60)/1.15,0,1)
  head=smoothmin(head,panel,.28)
 # Square-ish flat face, cheekbones and lower jaw, no protruding nose.
 face=ellipsoid(x,y,z,(16.42,16.96,0),(2.28,2.40,2.225),2.65)
 chin=ellipsoid(x,y,z,(16.58,15.10,0),(1.72,.80,1.64),2.4);face=smoothmin(face,chin,.22)
 for side in (-1,1):
  cheek=ellipsoid(x,y,z,(17.15,17.00,side*1.49),(1.12,.97,.72),2.2);face=smoothmin(face,cheek,.17)
  ear=ellipsoid(x,y,z,(15.50,17.07,side*2.44),(.73,1.02,.37),2.0);head=smoothmin(head,ear,.15)
 head=smoothmin(head,face,.24)
 # Shallow weathered eye sockets and lip line (not an exact facial scan).
 for side in (-1,1):
  eye=ellipsoid(x,y,z,(18.28,17.92,side*1.04),(.58,.29,.72),2.1);head=np.maximum(head,-eye)
  brow=ellipsoid(x,y,z,(18.05,18.30,side*1.10),(.55,.18,.78),2.0);head=smoothmin(head,brow,.095)
 # Missing nose abrasion, a broad scar rather than a restored projection.
 nose=ellipsoid(x,y,z,(18.67,17.22,.05),(.68,.76,.53),2.0);head=np.maximum(head,-nose)
 mouth=ellipsoid(x,y,z,(18.22,15.91,.01),(.40,.16,.94),2.1);head=np.maximum(head,-mouth)
 # Surviving broken uraeus remnant, no cobra head; cap below known height.
 remnant=ellipsoid(x,y,z,(17.25,19.65,0),(.38,.57,.44),2.3);head=smoothmin(head,remnant,.10)
 # North-side weathering gash hinted by a shallow irregular broad recess.
 damage=ellipsoid(x,y,z,(14.1,18.78,-3.95),(2.5,.20,.53),2.1);head=np.maximum(head,-damage)
 body=smoothmin(body,head,.35)
 # Conservative maximum bounds and no floor void; the present bedrock model
 # is solid. No invented internal cavities or passageways.
 body=np.maximum(body,-y)
 return body.astype(np.float32)

# Six tetrahedra tiled consistently along each cube's 0→7 diagonal.
CORNERS=np.array([(0,0,0),(1,0,0),(0,1,0),(1,1,0),(0,0,1),(1,0,1),(0,1,1),(1,1,1)],int)
TETS=((0,1,3,7),(0,3,2,7),(0,2,6,7),(0,6,4,7),(0,4,5,7),(0,5,1,7))
def march(spacing):
 xs=np.arange(-HALF-1,HALF+1.01,spacing,dtype=np.float32);ys=np.arange(-.8,H+1.01,spacing,dtype=np.float32);zs=np.arange(-W/2-1,W/2+1.01,spacing,dtype=np.float32)
 # Chunk slices keep peak memory bounded while the shared renderer is occupied.
 F=np.empty((len(xs),len(ys),len(zs)),np.float32)
 for i in range(0,len(xs),12):F[i:i+12]=field(xs[i:i+12,None,None],ys[None,:,None],zs[None,None,:])
 # Offset avoids exact zero grid samples and degenerate triangles.
 F-=1e-5
 mn=np.minimum.reduce([F[dx:len(xs)-1+dx,dy:len(ys)-1+dy,dz:len(zs)-1+dz] for dx,dy,dz in CORNERS]);mx=np.maximum.reduce([F[dx:len(xs)-1+dx,dy:len(ys)-1+dy,dz:len(zs)-1+dz] for dx,dy,dz in CORNERS]);cells=np.argwhere((mn<0)&(mx>0))
 print('grid',F.shape,'active',len(cells),flush=True);verts=[];faces=[];cache={};ny=len(ys);nz=len(zs)
 def p3(idx):return np.array([xs[idx[0]],ys[idx[1]],zs[idx[2]]],np.float64)
 def vert(a,b,va,vb):
  ia=(int(a[0])*ny+int(a[1]))*nz+int(a[2]);ib=(int(b[0])*ny+int(b[1]))*nz+int(b[2]);key=(min(ia,ib),max(ia,ib));i=cache.get(key)
  if i is None:
   t=float(va)/(float(va)-float(vb));v=p3(a)+(p3(b)-p3(a))*t;i=len(verts);cache[key]=i;verts.append(v)
  return i
 def face(a,b,c,direction):
  A,B,C=verts[a],verts[b],verts[c];u=B-A;v=C-A;cross=np.cross(u,v)
  if float(np.dot(cross,direction))<0:b,c=c,b
  if a!=b and b!=c and a!=c:faces.append((a,b,c))
 for ci in cells:
  corners=ci+CORNERS;val=F[corners[:,0],corners[:,1],corners[:,2]]
  for tet in TETS:
   ins=[i for i in tet if val[i]<0];outs=[i for i in tet if val[i]>=0]
   if not ins or not outs:continue
   direction=np.mean(corners[outs],axis=0)-np.mean(corners[ins],axis=0)
   if len(ins)==1 or len(outs)==1:
    a=ins[0] if len(ins)==1 else outs[0];other=outs if len(ins)==1 else ins;ids=[vert(corners[a],corners[b],val[a],val[b]) for b in other];face(*ids,direction)
   else:
    a,b=ins;c,d=outs;ids=[vert(corners[a],corners[c],val[a],val[c]),vert(corners[a],corners[d],val[a],val[d]),vert(corners[b],corners[d],val[b],val[d]),vert(corners[b],corners[c],val[b],val[c])];face(ids[0],ids[1],ids[2],direction);face(ids[0],ids[2],ids[3],direction)
 v=np.asarray(verts,np.float32);f=np.asarray(faces,np.int32)
 # Metric correction by tiny whole-axis normalization: exact overall external
 # dimensions are documented; local/intermediate contours are still interpreted.
 lo=v.min(0);hi=v.max(0);v[:,0]=(v[:,0]-(lo[0]+hi[0])/2)*L/(hi[0]-lo[0]);v[:,1]=(v[:,1]-lo[1])*H/(hi[1]-lo[1]);v[:,2]=(v[:,2]-(lo[2]+hi[2])/2)*W/(hi[2]-lo[2]);
 # Preserve measured back cap independently of head-height normalization. A
 # tapered rescale below y=BACK leaves head shape/bounds untouched.
 backmask=(v[:,0]<6)&(v[:,0]>-33)&(v[:,1]>7)&(v[:,1]<15);current=float(v[backmask,1].max());fscale=BACK/current;transition=np.clip((15-v[:,1])/2.0,0,1)*np.clip((10-v[:,0])/4.0,0,1);v[:,1]*=1+(fscale-1)*transition
 print('raw vertices',len(v),'faces',len(f),'bounds',v.min(0),v.max(0),'back before',current,'after',v[backmask,1].max(),flush=True)
 np.savez_compressed(ROOT/'sphinx-raw.npz',vertices=v,faces=f)
 with (ROOT/'sphinx-raw.obj').open('w') as o:
  o.write('# xArtists original interpreted Sphinx metric sculpt, not a scan\n');o.writelines(f'v {a:.6f} {b:.6f} {c:.6f}\n' for a,b,c in v);o.writelines(f'f {a+1} {b+1} {c+1}\n' for a,b,c in f)
 (ROOT/'raw-report.json').write_text(json.dumps({'grid':list(F.shape),'spacing':spacing,'vertices':len(v),'triangles':len(f),'bounds':[v.min(0).tolist(),v.max(0).tolist()],'backMax':float(v[backmask,1].max()),'originalBeforeScale':[lo.tolist(),hi.tolist()]},indent=2)+'\n')
if __name__=='__main__':march(float(sys.argv[1]) if len(sys.argv)>1 else .38)
