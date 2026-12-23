"""Reproject original xArtists DAILY Blender mesh into the game's local room coordinates.
No remote imports, executable asset payload, or external dependencies in game output.
"""
import bpy,bmesh,re,math,json,base64,struct,hashlib,sys
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1])
groups={}
skip={'Foundation','Individual limestone tessera','Gilt tooling','Armillary gold calibration bead','Scholar coat','Scholar head','Scholar leg','Scholar sleeve','Leather shoe'}
ratios={'Warm opal lamp':.14,'Capital scroll':.18,'Vessel handle':.22,'Abstract hand-inked strokes':.35,'Armillary engraved ring':.28,'Chandelier rim':.22,'Floor medallion':.18,'Column flute':.50,'Sconce mount':.30,'Chandelier arm':.36,'Original ceramic vessel':.40,'Window head':.70,'Capital cornice':.45,'Capital neck':.45,'Central shaft':.55,'Column foot':.45,'Hand-formed vellum page':.40,'Small symbolic terrestrial sphere':.36,'Central rosette':.25,'Rose middle':.25,'Rose window gilded outer':.30,'Rose tracery':.50,'Vault coffer rib':.8,'Hanging brass chain':.5}
book={'Focal sculpted archive plinth','Bronze sloping reading stand','Leather manuscript binding','Hand-formed vellum page','Abstract hand-inked strokes','Gold leaf page edge'}
sphere={'Armillary plinth','Armillary foot','Armillary pedestal','Small symbolic terrestrial sphere','Armillary engraved ring'}
ceramics={'Study artifact pedestal','Original ceramic vessel','Vessel handle'}
def coords(p):return (p.x,p.z*.80,-p.y*.87)
def normal(v):
 v=Vector((v.x,v.z/.80,-v.y/.87));v.normalize();return tuple(int(round(max(-1,min(1,x))*127)) for x in v)
objects=[o for o in sorted(bpy.data.objects,key=lambda o:o.name) if o.type=='MESH' and o.data.materials]
for o in objects:
 name=re.sub(r'\.\d+$','',o.name)
 o.modifiers.clear()
 if name in ratios:
  mod=o.modifiers.new('Game LOD','DECIMATE');mod.ratio=ratios[name];mod.use_collapse_triangulate=True
bpy.context.view_layer.update(); deps=bpy.context.evaluated_depsgraph_get()
for o in objects:
 if o.type!='MESH' or not o.data.materials:continue
 name=re.sub(r'\.\d+$','',o.name)
 if name in skip:continue
 material=o.data.materials[0]
 if name in book:part='manuscript'
 elif name in sphere:part='armillary'
 elif name in ceramics:
  # Select the amber artifact as the third interactive exhibit. Other two are solid decorative fixtures.
  part='ceramic' if o.location.x<-1 and name!='Original ceramic vessel' and o.location.y<5 else 'architecture'
  if name=='Original ceramic vessel':
   centroid=sum((v.co for v in o.data.vertices),Vector())/len(o.data.vertices)
   part='ceramic' if centroid.x<-1 and centroid.y<5 else 'architecture'
 else:part='architecture'
 # Scope and preserve the original surface positions; no Blender modifiers that inflate mesh size.
 key=(part,material.name)
 bm=bmesh.new(); ev=o.evaluated_get(deps); bm.from_mesh(ev.data);bmesh.ops.triangulate(bm,faces=list(bm.faces))
 bm.normal_update()
 p,n,i,lookup=groups.setdefault(key,([],[],[],{}))
 for f in bm.faces:
  if len(f.verts)!=3:continue
  # The coordinate transform is orientation-preserving. Normals use inverse scaling.
  for v in f.verts:
   w=coords(o.matrix_world@v.co)
   q=tuple(int(round(x*1000)) for x in w)
   vn=o.matrix_world.to_3x3().inverted().transposed()@(v.normal if f.smooth else f.normal);nn=normal(vn)
   k=q+nn
   if k not in lookup:lookup[k]=len(p)//3;p.extend(q);n.extend(nn)
   i.append(lookup[k])
 bm.free()
data=[]
for (part,name),(p,n,i,lookup) in groups.items():
 if not i:continue
 mat=bpy.data.materials[name].node_tree.nodes.get('Principled BSDF');col=tuple(mat.inputs['Base Color'].default_value[:3]);col=[round(max(0,min(1,v**.50)),4) for v in col]
 tag='metal' if mat.inputs['Metallic'].default_value>.5 else 'light' if name=='Warm opal' else 'glass' if name=='Deep blue storm outside' else 'wood' if 'wood' in name.lower() or 'walnut' in name.lower() or 'leather' in name.lower() else 'limestone' if 'limestone' in name.lower() or 'marble' in name.lower() else 'ceramic'
 if len(p)//3>=65536:raise ValueError('material index overflow')
 data.append(dict(part=part,material=name,tag=tag,color=col,vertices=len(p)//3,triangles=len(i)//3,positions=base64.b64encode(struct.pack('<'+'h'*len(p),*p)).decode(),normals=base64.b64encode(struct.pack('<'+'b'*len(n),*n)).decode(),indices=base64.b64encode(struct.pack('<'+'H'*len(i),*i)).decode()))
counts={k:sum(g['triangles'] for g in data if g['part']==k) for k in ('architecture','manuscript','armillary','ceramic')}
print('MESH COUNTS',counts,flush=True)
assert sum(counts.values())<=45000,counts
out.write_text('// Original authored DAILY scene: mesh data only, mm quantization, no third-party assets.\nexport const archiveMeshGroups='+json.dumps(data,separators=(',',':'))+';\nexport const archiveMeshCounts='+json.dumps(counts,separators=(',',':'))+';\n')
print(out, out.stat().st_size, hashlib.sha256(out.read_bytes()).hexdigest(),flush=True)
