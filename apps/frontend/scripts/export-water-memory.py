"""Convert the approved original Blender scene into compact, inert mesh data.
No external textures, no arbitrary code/data loader, no network. Millimetre-like
5 mm units (signed int16), material grouping, quantized normals and indices.
"""
import bpy,bmesh,re,math,json,base64,struct,hashlib,sys,collections
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
source=Path(bpy.data.filepath);source_digest=hashlib.sha256(source.read_bytes()).hexdigest()
# Renderable original field, not a reconstruction from the PNG. Distant stars
# and roof ridges use the existing game sky and LOD instead of thousands of rods.
skip={'Clay ridge lines','Shutter louvre','Sparse winter star field'}
ratio={'Evergreen foliage':.18,'Winter branch':.24,'Balcony iron':.32,'Carved arched head':.47,'Carved casement arch':.47,'Boat gunwale':.32,'Layered mountains':.55,'Winter full moon':.36,'Abstract ink lines':.42,'Reed stem':.30,'Instrument graduation':.45,'Cast iron lamp foot':.55,'Slender lamp post':.48,'Twisted garden trunk':.38,'Boat curved plank':.70,'Hand-cut quay stones':1}
objects=[o for o in sorted(bpy.data.objects,key=lambda o:o.name) if o.type=='MESH' and o.data.materials]
for o in objects:
 name=re.sub(r'\.\d+$','',o.name);o.modifiers.clear()
 if name in ratio:
  mod=o.modifiers.new('Original game LOD','DECIMATE');mod.ratio=ratio[name];mod.use_collapse_triangulate=True
bpy.context.view_layer.update();deps=bpy.context.evaluated_depsgraph_get();groups={};cnt=collections.Counter();scale=200
for o in objects:
 name=re.sub(r'\.\d+$','',o.name)
 if name in skip:continue
 # Fewer corner stones and roof dentils at a distance; keep their original silhouettes.
 suffix=re.search(r'\.(\d+)$',o.name);idx=int(suffix.group(1)) if suffix else 0
 if name in {'Rusticated corner ashlar','Carved roof cornice dentil'} and idx%2:continue
 mat=o.data.materials[0];bm=bmesh.new();ev=o.evaluated_get(deps);bm.from_mesh(ev.data);bmesh.ops.triangulate(bm,faces=list(bm.faces));bm.normal_update()
 key=(name in {'Layered mountains','Winter full moon'},mat.name)
 p,n,i,lookup=groups.setdefault(key,([],[],[],{}))
 for f in bm.faces:
  if len(f.verts)!=3:continue
  cnt[name]+=1
  for v in f.verts:
   w=o.matrix_world@v.co
   # Make the original reading ledge part of an accessible wall alcove rather
   # than blocking the entire quay; separate the first tree from its lamp.
   if name in {'Observation stone plinth','Observation ledge','Leather binding','Individual paper edges','Curving open vellum','Abstract ink lines','Survey instrument base','Survey vertical stem','Bronze graduated semicircle','Instrument graduation','Instrument needle'}:w.x+=1.35
   if name in {'Stone planter','Twisted garden trunk','Winter branch','Evergreen foliage'}:
    if abs(o.location.y+9.2)<.9:w.y-=1.5
    elif abs(o.location.y-12.7)<.9:w.y+=1.3
   if name in {'Cast iron lamp foot','Slender lamp post','Lantern base','Lantern warm glass','Lantern roof'} and abs(o.location.y-15)<.1:w.y+=2.3
   vn=o.matrix_world.to_3x3().inverted().transposed()@(v.normal if f.smooth else f.normal);vn.normalize()
   # Mountain silhouettes are scaled later as decorative background only.
   q=tuple(int(round(x*scale)) for x in w);nn=tuple(int(round(max(-1,min(1,k))*127)) for k in vn);k=q+nn
   if k not in lookup:lookup[k]=len(p)//3;p.extend(q);n.extend(nn)
   i.append(lookup[k])
 bm.free()
records=[]
for (background,name),(p,n,i,lookup) in groups.items():
 if not i:continue
 pmat=bpy.data.materials[name].node_tree.nodes.get('Principled BSDF');col=[round(max(0,min(1,x**.50)),4) for x in pmat.inputs['Base Color'].default_value[:3]];metal=pmat.inputs['Metallic'].default_value;emit=pmat.inputs['Emission Strength'].default_value
 lower=name.lower();tag='water' if name=='Water' else 'light' if emit>0 else 'metal' if metal>.5 else 'wood' if any(k in lower for k in ('oak','teak','wood','binding','boat rim')) else 'limestone' if any(k in lower for k in ('limestone','masonry','stone')) else 'plaster' if name.startswith('Facade') else 'stone'
 assert len(p)//3<65536 and max(p)<32768 and min(p)>=-32768,(name,len(p)//3,max(p),min(p))
 records.append(dict(name=name,background=background,tag=tag,color=col,vertices=len(p)//3,triangles=len(i)//3,positions=base64.b64encode(struct.pack('<'+'h'*len(p),*p)).decode(),normals=base64.b64encode(struct.pack('<'+'b'*len(n),*n)).decode(),indices=base64.b64encode(struct.pack('<'+'H'*len(i),*i)).decode()))
tri=sum(g['triangles'] for g in records);print('MESH TRIANGLES',tri,'GROUPS',len(records),'top',cnt.most_common(15),flush=True);assert tri<=60000,tri
# Each data page stays bounded. Large groups split by triangle batches; remap
# vertex indices to a closed local table so the module is always < 220 KiB.
def split(g,max_tri=3800):
 if g['triangles']<=max_tri:return [g]
 p=struct.unpack('<'+'h'*g['vertices']*3,base64.b64decode(g['positions']));n=struct.unpack('<'+'b'*g['vertices']*3,base64.b64decode(g['normals']));ii=struct.unpack('<'+'H'*g['triangles']*3,base64.b64decode(g['indices']));ans=[]
 for start in range(0,len(ii),max_tri*3):
  pp=[];nn=[];jj=[];lookup={}
  for v in ii[start:start+max_tri*3]:
   if v not in lookup:lookup[v]=len(pp)//3;pp.extend(p[v*3:v*3+3]);nn.extend(n[v*3:v*3+3])
   jj.append(lookup[v])
  ans.append({**g,'vertices':len(pp)//3,'triangles':len(jj)//3,'positions':base64.b64encode(struct.pack('<'+'h'*len(pp),*pp)).decode(),'normals':base64.b64encode(struct.pack('<'+'b'*len(nn),*nn)).decode(),'indices':base64.b64encode(struct.pack('<'+'H'*len(jj),*jj)).decode()})
 return ans
pages=[];page=[];size=0
for g in [q for r in records for q in split(r)]:
 length=len(json.dumps(g,separators=(',',':')))
 if page and size+length>180000:pages.append(page);page=[];size=0
 page.append(g);size+=length
if page:pages.append(page)
for j,page in enumerate(pages):
 path=out/f'city-water-memory-pack-{j}.mjs';path.write_text('// Original approved Blender geometry; fixed, inert quantized data.\nexport default '+json.dumps(page,separators=(',',':'))+';\n');print(path.name,path.stat().st_size)
imports='\n'.join(f"import p{j} from './city-water-memory-pack-{j}.mjs';" for j in range(len(pages)))
(out/'city-water-memory-pack.mjs').write_text(imports+'\nexport const waterMeshGroups=['+','.join(f'...p{j}' for j in range(len(pages)))+'];\nexport const waterMeshTriangles='+str(tri)+';\nexport const waterSourceDigest='+json.dumps(source_digest)+';\n')
print('source digest',source_digest)
