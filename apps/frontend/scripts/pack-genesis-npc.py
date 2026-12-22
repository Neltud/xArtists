"""Pack the authorized xArtists rigged GLBs for the game's existing WebGL renderer.
One interleaved vertex buffer, one index buffer per LOD; a shared embedded PNG skin
texture and baked matrices from the actual source animation (no runtime glTF dependency).
Usage: python scripts/pack-genesis-npc.py SOURCE_DIR ORIGINAL_DIR DEST_DIR
Requires numpy and Pillow; source GLB and original image stay under artist control."""
import base64,gzip,hashlib,io,json,math,struct,sys
from pathlib import Path
import numpy as np
from PIL import Image
src,original,dest=map(Path,sys.argv[1:4]);dest.mkdir(parents=True,exist_ok=True)
IDS=[32,136,176]
DT={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4',5120:'i1',5122:'<i2'};N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
dtype=np.dtype([('pos','<i2',3),('norm','i1',3),('pad','u1'),('uv','<u2',2),('color','u1',4),('joints','u1',4),('weights','u1',4),('surface','u1',2)],align=False)
assert dtype.itemsize==28
def load(path):
 b=path.read_bytes();magic,ver,size=struct.unpack_from('<4sII',b);assert magic==b'glTF' and ver==2 and size==len(b)
 n,t=struct.unpack_from('<I4s',b,12);assert t==b'JSON';j=json.loads(b[20:20+n]);size2,t2=struct.unpack_from('<I4s',b,20+n);assert t2==b'BIN\x00'
 raw=b[28+n:28+n+size2]
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];ct=np.dtype(DT[a['componentType']]);c=N[a['type']];step=v.get('byteStride',ct.itemsize*c);off=v.get('byteOffset',0)+a.get('byteOffset',0)
  x=np.ndarray((a['count'],c),dtype=ct,buffer=raw,offset=off,strides=(step,ct.itemsize)).copy()
  if a.get('normalized'):x=x.astype('float32')/np.iinfo(ct).max
  return x
 return j,raw,acc,hashlib.sha256(b).hexdigest()
def srgb(a):
 a=np.clip(a,0,1);return np.where(a<.0031308,12.92*a,1.055*np.power(a,1/2.4)-.055)
def trs(n):
 x,y,z,w=n.get('rotation',[0,0,0,1]);l=math.sqrt(x*x+y*y+z*z+w*w);x,y,z,w=[a/l for a in (x,y,z,w)]
 m=np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w,0],[2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w,0],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y,0],[0,0,0,1]],dtype='float64')
 m[:3,:3]*=np.asarray(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);return m
def pack_lod(path):
 j,raw,acc,sha=load(path);skin=j['skins'][0];assert len(skin['joints'])==20 and len(j['images'])==1
 verts=[];indices=[];offset=0
 for node in j['nodes']:
  if 'mesh' not in node:continue
  assert node.get('skin')==0 and not any(k in node for k in ('matrix','translation','rotation','scale'))
  for prim in j['meshes'][node['mesh']]['primitives']:
   assert prim.get('mode',4)==4;at=prim['attributes'];p=acc(at['POSITION']);n=acc(at['NORMAL']);uv=acc(at['TEXCOORD_0']) if 'TEXCOORD_0'in at else np.zeros((len(p),2))
   joints=acc(at['JOINTS_0']);weights=acc(at['WEIGHTS_0']);assert np.max(joints)<20
   w=weights/np.sum(weights,axis=1,keepdims=True)
   q=np.floor(w*255+.5).astype('int16');q[:,0]+=255-q.sum(axis=1);assert q.min()>=0 and q.max()<=255
   rgba=np.zeros((len(p),4),dtype='uint8');m=j['materials'][prim['material']]['pbrMetallicRoughness'];rgba[:,:3]=np.round(srgb(m.get('baseColorFactor',[1,1,1,1])[:3])*255).astype('uint8');rgba[:,3]=255 if 'baseColorTexture'in m else 0
   v=np.zeros(len(p),dtype=dtype);v['pos']=np.round(p*8192).astype('int16');v['norm']=np.round(np.clip(n,-1,1)*127).astype('int8');v['uv']=np.round(np.clip(uv,0,1)*65535).astype('uint16');v['color']=rgba;v['joints']=joints;v['weights']=q;v['surface']=[round(m.get('metallicFactor',0)*255),round(m.get('roughnessFactor',1)*255)]
   verts.append(v);ind=acc(prim['indices']).reshape(-1).astype('uint32')+offset;indices.append(ind);offset+=len(p)
 v=np.concatenate(verts);ind=np.concatenate(indices);assert len(v)<65536 and ind.max()<len(v)
 img=j['images'][0];view=j['bufferViews'][img['bufferView']];off=view.get('byteOffset',0);png=raw[off:off+view['byteLength']]
 parents={}
 for k,n in enumerate(j['nodes']):
  for child in n.get('children',[]):parents[child]=k
 inverse=acc(skin['inverseBindMatrices']).reshape(20,4,4).transpose(0,2,1)
 base=j['nodes']
 # Verify rest-pose bind identity, exact hierarchy ordering.
 def joint_matrices(nodes):
  cache={}
  def global_matrix(i):
   if i not in cache:
    a=trs(nodes[i]);cache[i]=global_matrix(parents[i])@a if i in parents else a
   return cache[i]
  return np.stack([global_matrix(k)@inverse[b] for b,k in enumerate(skin['joints'])])
 rest=joint_matrices(base);assert np.max(np.abs(rest-np.eye(4)))<1e-3
 # Baked joint samples at the source 24 Hz, preserving the actual exported clips.
 # Offset each clip to sole contact, keeping the author's height and collision anchor.
 pp=np.column_stack([v['pos'].astype('float64')/8192,np.ones(len(v))]);jw=v['joints'];ww=v['weights'].astype('float64')/255
 clips={}
 for animation in j['animations']:
  series=[]
  for ch in animation['channels']:
   s=animation['samplers'][ch['sampler']];series.append((ch['target']['node'],ch['target']['path'],acc(s['input']).reshape(-1),acc(s['output'])))
  end=max(float(t[-1]) for _,_,t,_ in series);start=min(float(t[0]) for _,_,t,_ in series);count=round((end-start)*24)+1;frames=[]
  for t in np.linspace(start,end,count):
   nodes=[dict(n) for n in base]
   for node,prop,times,out in series:
    k=max(0,min(len(times)-1,int(np.searchsorted(times,t+1e-6,side='right')-1)));nodes[node][prop]=out[k].tolist()
   mat=joint_matrices(nodes)
   yp=np.zeros(len(v))
   for k in range(4):yp+=np.einsum('ij,ij->i',mat[jw[:,k],1,:],pp)*ww[:,k]
   assert np.all(np.isfinite(yp));miny=float(yp.min());assert -.25<miny<.35
   mat[:,1,3]-=miny
   frames.append(mat.transpose(0,2,1).astype('<f4'))
  clips[animation['name']]={'frames':np.stack(frames),'duration':end-start,'count':count}
 return {'v':v,'i':ind.astype('<u2'),'png':png,'clips':clips,'sha':sha}
for i in IDS:
 near=pack_lod(src/f'xa-{i:04}-near-rig.glb');far=pack_lod(src/f'xa-{i:04}-far-rig.glb')
 # Use far skeleton samples for both LODs; the exporter has identical hierarchy.
 for name in near['clips']:
  assert near['clips'][name]['frames'].shape==far['clips'][name]['frames'].shape
  assert np.max(np.abs(near['clips'][name]['frames']-far['clips'][name]['frames']))<.03
 data=bytearray();head={'version':1,'id':i,'stride':28,'joints':20,'lods':{},'clips':{}}
 def add(blob):
  while len(data)%4:data.append(0)
  off=len(data);data.extend(blob);return {'offset':off,'bytes':len(blob)}
 for name,lod in [('near',near),('far',far)]:
  head['lods'][name]={'vertices':len(lod['v']),'indices':len(lod['i']),'vertex':add(lod['v'].tobytes()),'index':add(lod['i'].tobytes()),'source_sha256':lod['sha']}
 head['texture']=add(near['png'])
 art=original/f'xArtists{i:04}.png';im=Image.open(art).convert('RGB');im.thumbnail((340,340));ioo=io.BytesIO();im.save(ioo,format='WEBP',quality=86);head['original']=add(ioo.getvalue());head['original_sha256']=hashlib.sha256(art.read_bytes()).hexdigest()
 for name,c in far['clips'].items():head['clips'][name]={'duration':c['duration'],'count':c['count'],'data':add(c['frames'].tobytes())}
 header=json.dumps(head,separators=(',',':')).encode();header+=b' ' *((-len(header))%4);blob=b'XANP'+struct.pack('<I',len(header))+header+data
 gz=gzip.compress(blob,compresslevel=9,mtime=0);encoded=base64.b64encode(gz).decode();name=f'xa-{i:04}.mjs';(dest/name).write_text('// Authorized xArtists original art and rigged mesh; generated pack.\nexport default '+json.dumps(encoded)+';\n')
 print(name,'raw',len(blob),'compressed',len(gz),'base64',len(encoded),'near',head['lods']['near']['indices']//3,'far',head['lods']['far']['indices']//3)
