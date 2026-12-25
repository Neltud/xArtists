"""Generate two source-specific, 360-degree Genesis character packs.
Original portraits were reviewed from the artist-authorized collection; original
SHA is recorded; embedded previews use the existing 144px authorized roster.
No source PNG, GLB or other original artwork is copied. Lower body derives
from the repository's existing MakeHuman CC0 skinned body, tailored below.
The head, rear hair, ornaments and relief are new artist-inspired geometry.
The hidden sides/legs/garment are interpretive, never a scan or NFT metadata.
Run from frontend: python scripts/sculpt-genesis-expansion.py
"""
import base64,gzip,hashlib,io,json,math,struct
from pathlib import Path
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]/'public/game/art/genesis-npc'
DT=np.dtype([('pos','<i2',3),('norm','i1',3),('pad','u1'),('uv','<u2',2),('color','u1',4),('joints','u1',4),('weights','u1',4),('surface','u1',2)],align=False)
SOURCE={10:('0891c77a754a47c887d3ec1a1f50f5727bd4489885f5ea65bcee7b0c4c81c47d',4,'c6d24c006fd0fac8faeed86d2de939b9c9326b7e4ce75bef88ed11aa43c27eb5'),12:('597e75f1d8e81a8b91d10a6a86ffb85407f046427f034afcb2bb8a25e679386f',9,'5ac907423f57a6218a34ff0b0cba30e0d3d7f7fab8daf5ee77cac370129316ea')}
INK=(15,22,29); IVORY=(239,241,231); CYAN=(22,161,205); ICE=(168,232,241); BLUE=(21,76,138); PINK=(215,140,132)
def G(x,m,r):return math.exp(-((x-m)/r)**2)
def rgb(a,b,k):return tuple(round(x+(y-x)*max(0,min(1,k))) for x,y in zip(a,b))
def unit(x):
 a=np.array(x,dtype=float);return a/max(np.linalg.norm(a),1e-12)
def load(id):
 path=ROOT/f'xa-{id:04}.mjs';s=path.read_text().split('export default ',1)[1];raw=gzip.decompress(base64.b64decode(json.loads(s.rstrip().rstrip(';'))))
 h=struct.unpack_from('<I',raw,4)[0];meta=json.loads(raw[8:8+h]);data=raw[8+h:]
 def read(rec):return data[rec['offset']:rec['offset']+rec['bytes']]
 return meta,read
class Mesh:
 def __init__(self):self.points=[];self.faces=[]
 def add(self,p,n,c,joints=(5,0,0,0),weights=(255,0,0,0),metal=0,rough=170):
  i=len(self.points);self.points.append((p,unit(n),c,joints,weights,metal,rough));return i
 def tri(self,a,b,c):self.faces.append((a,b,c))
 def quad(self,a,b,c,d):self.tri(a,b,c);self.tri(a,c,d)
 def sample(self,f,rows,cols,joints=(5,0,0,0),weights=(255,0,0,0),metal=0,rough=170):
  grid=[]
  for j in range(rows+1):
   row=[];t=j/rows
   for k in range(cols):
    u=k/cols;p,c=f(t,u)
    a=np.asarray(f(min(1,t+.0001),u)[0])-np.asarray(f(max(0,t-.0001),u)[0])
    b=np.asarray(f(t,(u+.0001)%1)[0])-np.asarray(f(t,(u-.0001)%1)[0])
    n=unit(np.cross(b,a));row.append(self.add(p,n,c,joints,weights,metal,rough))
   grid.append(row)
  for j in range(rows):
   for k in range(cols):self.quad(grid[j][k],grid[j][(k+1)%cols],grid[j+1][(k+1)%cols],grid[j+1][k])
 def ellipse(self,center,scale,c,detail,metal=0,rough=148):
  def f(t,u):
   a=-math.pi/2+.002+t*(math.pi-.004);b=u*2*math.pi
   return ([center[0]+scale[0]*math.cos(a)*math.sin(b),center[1]+scale[1]*math.sin(a),center[2]+scale[2]*math.cos(a)*math.cos(b)],c)
  self.sample(f,12 if detail else 6,18 if detail else 9,metal=metal,rough=rough)
 def tube(self,path,r,c,detail,joints=(5,0,0,0),weights=(255,0,0,0),sides=None,metal=0,rough=150):
  q=np.asarray(path,dtype=float);sides=sides or (9 if detail else 5);grid=[]
  for k,p in enumerate(q):
   tangent=unit(q[min(k+1,len(q)-1)]-q[max(k-1,0)]);axis=np.array([0,0,1.]) if abs(tangent[2])<.9 else np.array([0,1.,0])
   n=unit(np.cross(tangent,axis));b=unit(np.cross(tangent,n));row=[]
   for j in range(sides):
    a=j*2*math.pi/sides;v=n*math.cos(a)+b*math.sin(a);rad=r*(.60+.40*math.sin(math.pi*k/(len(q)-1)));row.append(self.add(p+rad*v,v,c,joints,weights,metal,rough))
   grid.append(row)
  for k in range(len(grid)-1):
   for j in range(sides):self.quad(grid[k][j],grid[k][(j+1)%sides],grid[k+1][(j+1)%sides],grid[k+1][j])
  for row,p,sgn in [(grid[0],q[0],-1),(grid[-1],q[-1],1)]:
   k=self.add(p,unit((q[-1]-q[0])*sgn),c,joints,weights,metal,rough)
   for j in range(sides):self.tri(k,row[(j+1)%sides],row[j]) if sgn<0 else self.tri(k,row[j],row[(j+1)%sides])
 def arrays(self):
  v=np.zeros(len(self.points),dtype=DT)
  for i,(p,n,c,j,w,m,r) in enumerate(self.points):
   v[i]['pos']=np.round(np.asarray(p)*8192).astype('int16');v[i]['norm']=np.round(n*127).astype('int8');v[i]['color']=(*c,0);v[i]['joints']=j;v[i]['weights']=w;v[i]['surface']=(m,r)
  return v,np.asarray(self.faces,dtype='<u2').reshape(-1)
def sculpt(id,body,ind,detail):
 # Reuse the CC0 anatomical skeleton below the neck, not another face or hair.
 # Remove entire head bone and all projected vertices; compact to used vertices.
 used=ind.reshape(-1,3)
 head=(body['weights'][:,0]>=128)&(body['joints'][:,0]==5)
 # Keep only strictly lower anatomical neck; no inherited head material.
 keep=~(head[used].any(axis=1)| (body['color'][used,3]>0).any(axis=1))
 idx=np.unique(used[keep]);remap=np.full(len(body),-1,dtype='int64');remap[idx]=np.arange(len(idx))
 v=body[idx].copy();ind=remap[used[keep]].reshape(-1).astype('<u2')
 p=v['pos'].astype(float)/8192;x,y,z=p.T
 # Distinct costume geometry: long formal enamel coat XA10, fitted white/
 # cyan fluted expedition tabard XA12. Preserve shoes/skin weights/foot contact.
 torso=(np.abs(x)<.245)&(y>.52)&(y<1.53)
 shoulder=np.exp(-((y-1.42)/.10)**2)
 waist=np.exp(-((y-1.10)/.18)**2)
 hem=np.exp(-((y-.60)/.22)**2)
 if id==10:
  sx=1+.09*shoulder-.07*waist+.14*hem;sz=1+.035*shoulder+.10*hem
 else:
  sx=1+.13*shoulder-.11*waist;sz=1+.075*shoulder-.05*waist
 # Only garment surface, never articulated extremities or exposed skin.
 old=v['color'][:,:3].copy()
 skin=np.all(old==([219,196,186] if id==10 else [221,203,192]),axis=1)
 mask=torso&~skin
 p[mask,0]*=sx[mask];p[mask,2]*=sz[mask]
 # Recalculate normal under anisotropic deformation (small gradients ignored).
 norm=v['norm'].astype(float)/127;norm[mask,0]/=sx[mask];norm[mask,2]/=sz[mask]
 norm/=np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1e-8)
 v['pos']=np.round(p*8192).astype('int16');v['norm']=np.round(norm*127).astype('int8')
 palette=({(226,177,89):ICE,(173,77,44):CYAN,(90,66,60):(31,44,55),(218,197,173):IVORY,(44,46,56):(22,27,34),(40,35,43):(18,25,32),(158,166,175):(124,160,174)} if id==10 else {(29,175,203):CYAN,(221,149,80):ICE,(31,38,43):(33,46,57),(41,64,72):IVORY,(39,54,60):(28,43,52),(202,76,38):BLUE,(29,95,116):(169,217,224),(234,235,226):IVORY,(158,166,175):(120,161,174)})
 for a,b in palette.items():v['color'][np.all(old==a,axis=1),:3]=b
 v['color'][skin,:3]=(231,224,211);v['color'][:,3]=0
 # Tailored garment patterns are relief rather than painted recolor; their
 # weights are sampled from the underlying anatomically articulated garment.
 mesh=Mesh()
 def anchored_tube(path,r,c):
  # Anchor each seam to nearest existing garment surface in the appropriate
  # front/back hemisphere, preventing detached trim after tailoring.
  surface=[]
  for px,py,pz in path:
   sign=1 if pz>0 else -1
   score=(p[:,0]-px)**2+(p[:,1]-py)**2 + (np.maximum(0,-sign*p[:,2]))**2*8
   score[~mask]=100
   near=np.argsort(score)[:6];q=near[np.argmax(sign*p[near,2])]
   surface.append([px,py,p[q,2]+sign*(r*.75+.003)])
  mid=np.mean(surface,axis=0);q=np.argmin(np.sum((p-mid)**2,axis=1))
  mesh.tube(surface,r,c,detail,tuple(v[q]['joints']),tuple(v[q]['weights']),metal=52)
 if id==10:
  # Raised diagonal scarf, left shoulder accent and back seam.
  anchored_tube([[-.17,1.39,.16],[-.10,1.34,.19],[-.01,1.28,.205],[.08,1.21,.19],[.14,1.13,.16]],.013,ICE)
  anchored_tube([[-.16,1.41,.125],[-.15,1.35,.17],[-.12,1.29,.19]],.012,CYAN)
  anchored_tube([[0,1.37,-.115],[0,1.27,-.13],[0,1.16,-.13]],.009,CYAN)
 else:
  for s in [-1,1]:
   anchored_tube([[s*.12,1.40,.11],[s*.10,1.34,.165],[s*.086,1.27,.20],[s*.07,1.20,.20]],.013,BLUE)
   anchored_tube([[s*.13,1.39,-.08],[s*.10,1.32,-.13],[s*.07,1.26,-.14]],.012,CYAN)
  anchored_tube([[-.11,1.13,.18],[-.055,1.11,.195],[0,1.10,.20],[.055,1.11,.195],[.11,1.13,.18]],.010,CYAN)
 # A complete newly shaped head shell, with actual rear volume and facial
 # landmark relief. y and z align with the preserved twenty-joint bind.
 yc=1.664 if id==10 else 1.651;ry=.137 if id==10 else .125;rx=.098 if id==10 else .112
 def center(y):return -.004+.005*G(y,1.59,.05) if id==10 else .002-.004*G(y,1.75,.043)
 def width(y):
  t=max(-1,min(1,(y-yc)/ry));return rx*math.sqrt(max(0,1-t*t))*(1+(.05 if id==10 else .15)*G(t,-.25,.4)-(.17 if id==10 else .20)*G(t,-.76,.24))
 def headFront(x,y):
  t=max(-1,min(1,(y-yc)/ry));u=x-center(y);s=math.sqrt(max(0,1-max(-1,min(1,u/max(.0005,width(y))))**2))
  z=.032+s*(.135*math.sqrt(max(0,1-t*t))+( .021 if id==10 else .012)*G(u,0,.020)*G(y,1.648,.035)+.021*G(u,0,.028)*G(y,1.625,.017)+(.009 if id==10 else .022)*G(abs(u),.051,.032)*G(y,1.637,.043)-.010*G(abs(u),.044,.022)*G(y,1.674,.017)+.040*G(u,0,.036)*G(y,1.558,.024)+.021*G(u,0,.034)*G(y,1.596,.011)+.023*G(u,0,.030)*G(y,1.582,.009))
  return z
 def face(t,u):
  a=-math.pi/2+.003+t*(math.pi-.006);b=u*2*math.pi;y=yc+ry*math.sin(a);x=center(y)+width(y)*math.sin(b)
  z=headFront(x,y) if math.cos(b)>=0 else .032+.115*math.cos(a)*math.cos(b)
  c=rgb(IVORY,PINK,(.52 if id==10 else .63)*G(x,.043,.041)*G(y,1.59,.047));c=rgb(c,INK, max(0,(abs(math.sin(b))-.86)*5) if math.cos(b)>0 else .20)
  return ([x,y,z],c)
 mesh.sample(face,28 if detail else 14,36 if detail else 18)
 def paint(path,r,c):mesh.tube([[x,y,headFront(x,y)+.003] for x,y in path],r,c,detail)
 def eye(cx,cy,w,h,c=INK):
  # Low relief 3D eyelid surface and pupil; marks stay on sculpted face.
  mesh.ellipse((cx,cy,headFront(cx,cy)+.001),(w,h,.009),c,detail,rough=96)
 if id==10:
  # Strongly asymmetric block outlines and swept dark lip silhouette.
  eye(-.043,1.677,.024,.014);eye(.040,1.676,.023,.013)
  paint([[-.074,1.689],[-.052,1.707],[-.028,1.704],[-.010,1.690],[-.009,1.652],[-.010,1.628]],.007,INK)
  paint([[.018,1.692],[.029,1.706],[.053,1.707],[.070,1.689]],.008,INK)
  paint([[-.028,1.596],[-.003,1.601],[.027,1.600],[.047,1.609]],.010,INK)
  paint([[-.024,1.583],[-.003,1.579],[.023,1.593]],.006,INK)
  # Black/white sweeping locks wrap around the skull, visibly raised.
  for sign in [-1,1]:
   for k in range(4):
    a=.07*k;path=[]
    for t in np.linspace(0,1,16 if detail else 8):
     path.append([sign*(.007+.018*k+.092*math.sin(t*math.pi*.61)),1.793-.29*t+.025*math.sin(t*math.pi),.008+.092*math.cos(t*math.pi*.8)-a*.15])
    mesh.tube(path,.016 if k%2 else .019,IVORY if k%2==0 else INK,detail)
  mesh.ellipse((0,1.681,-.025),(.111,.137,.103),INK,detail)
  # Rear swept strands follow the cap volume; no bare smooth ball at the back.
  for k in range(5):
   a=-.75+k*.375
   path=[]
   for t in np.linspace(0,1,16 if detail else 8):
    y=1.790-.255*t;r=math.sqrt(max(.08,1-((y-1.681)/.142)**2))
    path.append([.113*r*math.sin(a+.20*math.sin(math.pi*t)),y,-.025-.105*r*math.cos(a+.20*math.sin(math.pi*t))])
   mesh.tube(path,.0105,IVORY if k in [0,2,4] else INK,detail)
  # Blue flower and curved cuff on the left side, a physical jewel in 360°.
  centerp=np.array([-.112,1.607,.058])
  for k in range(5):
   a=math.tau*k/5;mesh.ellipse(centerp+np.array([.028*math.cos(a),.028*math.sin(a),0]),(.020,.014,.013),ICE if k%2 else CYAN,detail,metal=28)
  mesh.ellipse(centerp,(.015,.015,.017),BLUE,detail,metal=80)
 else:
  # Source's broad oval visor-like black eyes and steep central nose profile.
  eye(-.044,1.650,.039,.020);eye(.043,1.651,.038,.020)
  paint([[-.083,1.659],[-.052,1.671],[-.017,1.668],[0,1.658],[.021,1.666],[.053,1.671],[.083,1.659]],.007,INK)
  paint([[-.025,1.618],[0,1.613],[.027,1.617]],.008,INK)
  paint([[-.039,1.589],[-.017,1.592],[.014,1.593],[.039,1.591]],.0065,INK)
  paint([[-.019,1.579],[.002,1.574],[.020,1.578]],.007,INK)
  # Very different curly headdress, individually curved spiral tubes on and
  # all around the head crown. Open centers, raised turquoise ornaments.
  mesh.ellipse((0,1.680,-.018),(.123,.127,.106),IVORY,detail)
  for k in range(10):
   a=math.tau*k/10;cx=.140*math.sin(a);cz=.018+.113*math.cos(a);cy=1.744+.031*math.cos(a*2)
   # each spiral lies on local tangent plane; back spirals visible too
   normal=np.array([math.sin(a),0,math.cos(a)]);tangent=np.array([math.cos(a),0,-math.sin(a)])
   path=[]
   for t in np.linspace(0,1,25 if detail else 12):
    r=.034*(1-.79*t);b=t*math.tau*1.35
    path.append(np.array([cx,cy,cz])+tangent*(r*math.cos(b))+np.array([0,r*math.sin(b),0])+normal*(.013+.009*t))
   mesh.tube(path,.009,INK,detail,metal=36)
   mesh.ellipse((cx,cy+.035,cz),(.023,.026,.021),CYAN if k%3 else BLUE,detail,metal=30)
  # A second staggered row of rear spirals gives the coif ornate volume
  # from behind rather than a smooth white ball.
  for k in range(5):
   a=math.pi*.57+math.pi*.86*k/4;cx=.114*math.sin(a);cz=-.020+.111*math.cos(a);cy=1.660+.016*math.cos(a)
   normal=np.array([math.sin(a),0,math.cos(a)]);tangent=np.array([math.cos(a),0,-math.sin(a)])
   path=[]
   for t in np.linspace(0,1,19 if detail else 9):
    r=.027*(1-.79*t);b=t*math.tau*1.35
    path.append(np.array([cx,cy,cz])+tangent*(r*math.cos(b))+np.array([0,r*math.sin(b),0])+normal*(.006+.008*t))
   mesh.tube(path,.0068,INK,detail,metal=36)
   mesh.ellipse((cx,cy+.025,cz),(.014,.019,.016),CYAN,detail,metal=28)
  for s in [-1,1]:
   mesh.tube([[s*.114,1.70,.052],[s*.141,1.66,.044],[s*.153,1.60,.022],[s*.122,1.548,.003]],.018,IVORY,detail)
   mesh.tube([[s*.115,1.69,.06],[s*.135,1.65,.066],[s*.13,1.60,.038]],.0075,CYAN,detail)
 addv,addi=mesh.arrays();assert len(v)+len(addv)<65536
 return np.concatenate([v,addv]),np.concatenate([ind,addi+len(v)]).astype('<u2')
def make(id):
 original_sha,base_id,expected_base=SOURCE[id];meta,read=load(base_id);assert meta['original_sha256']==expected_base
 # Reuse only source art's already-published dialogue atlas tile; no raw art.
 index=id-1;page=index//49+1;tile=index%49
 atlas=(ROOT/f'roster-{page}.mjs').read_text().split('export default ',1)[1]
 src=Image.open(io.BytesIO(base64.b64decode(json.loads(atlas.rstrip().rstrip(';')))))
 x,y=tile%7*144,tile//7*144;out=io.BytesIO();src.crop((x,y,x+144,y+144)).save(out,'WEBP',quality=86)
 tex=io.BytesIO();Image.new('RGB',(1,1),(255,255,255)).save(tex,'PNG')
 data=bytearray();head={'version':1,'id':id,'stride':28,'joints':20,'lods':{},'clips':{},'derived_cc0_body':base_id,'original_sha256':original_sha,'preview_source':'existing authorized roster tile','interpretation':'source-specific original geometry; hidden anatomy and costume interpretive'}
 def add(blob):
  while len(data)%4:data.append(0)
  o=len(data);data.extend(blob);return {'offset':o,'bytes':len(blob)}
 for key,l in meta['lods'].items():
  original=np.frombuffer(read(l['vertex']),dtype=DT);indices=np.frombuffer(read(l['index']),dtype='<u2')
  v,i=sculpt(id,original,indices,key=='near');vb=v.tobytes();ib=i.tobytes()
  assert i.max()<len(v) and len(i)//3<=(35000 if key=='near' else 12000) and len(vb)<=1200000
  assert np.all(v['weights'].sum(axis=1)==255) and np.all(v['joints']<20) and np.all(v['color'][:,3]==0)
  head['lods'][key]={'vertices':len(v),'indices':len(i),'vertex':add(vb),'index':add(ib),'source_sha256':hashlib.sha256(vb+ib).hexdigest(),'derived_body_source_sha256':l['source_sha256']}
  print(id,key,len(v),len(i)//3)
 head['texture']=add(tex.getvalue());head['original']=add(out.getvalue())
 for name,c in meta['clips'].items():head['clips'][name]={'duration':c['duration'],'count':c['count'],'data':add(read(c['data']))}
 h=json.dumps(head,separators=(',',':')).encode();h+=b' '*((-len(h))%4);blob=b'XANP'+struct.pack('<I',len(h))+h+data
 gz=gzip.compress(blob,compresslevel=9,mtime=0);encoded=base64.b64encode(gz).decode();assert len(blob)<1800000 and len(encoded)<1100000
 (ROOT/f'xa-{id:04}.mjs').write_text('// Artist-authorized, individual fully volumetric adaptation; generated pack.\nexport default '+json.dumps(encoded)+';\n')
 print(id,len(blob),len(encoded),hashlib.sha256(blob).hexdigest())
if __name__=='__main__':
 for id in SOURCE:make(id)
