import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {productForPart} from './vendor-ray.mjs';
import {worldFromLocal,vendorActorPosition} from './vendor-registry.mjs';
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const fract=x=>x-Math.floor(x);
const hash=(x,y,s)=>fract(Math.sin(x*127.1+y*311.7+s*67.11)*43758.5453);
const smooth=t=>t*t*(3-2*t);
function noise(u,v,f,s){const x=u*f,y=v*f,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j),q=(x,y)=>hash((x+f)%f,(y+f)%f,s);return (q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b}
// All maps are original deterministic procedural textures, not source photos.
// Generated on the CPU; 128 x 128 mobile and 256 x 256 desktop.
export function materialMaps(T=THREE,{size=128}={}){
  if(![128,256].includes(size))throw new RangeError('texture size must be 128 or 256');
  const out={};const spec={
    wood:{rgb:[134,95,64],rough:.93,scale:.015,seed:1},
    canvas:{rgb:[194,155,113],rough:.95,scale:.012,seed:2},
    red:{rgb:[122,57,51],rough:.94,scale:.012,seed:3},
    violet:{rgb:[81,55,96],rough:.88,scale:.012,seed:4},
    stone:{rgb:[210,191,157],rough:.96,scale:.017,seed:5},
    paper:{rgb:[228,210,171],rough:.94,scale:.007,seed:6}
  };
  for(const [name,s] of Object.entries(spec)){
    const color=new Uint8Array(size*size*4),bump=new Uint8Array(size*size*4);
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const u=i/size,v=j/size,grain=hash(i,j,s.seed)-.5,macro=noise(u,v,8,s.seed)-.5;
      let detail=0,rough=0;
      if(name==='wood'){const lines=Math.sin(2*Math.PI*(u*24+.65*Math.sin(v*Math.PI*4)+.34*noise(u,v,4,s.seed)));detail=.22*lines+.21*macro+.08*grain;rough=.36*lines+.14*grain;}
      else if(name==='canvas'||name==='red'||name==='violet'){const warp=Math.sin(2*Math.PI*u*24),weft=Math.sin(2*Math.PI*v*24),yarn=.5*warp+.5*weft;detail=.085*yarn+.17*macro+.055*grain;rough=.48*yarn+.11*grain;}
      else if(name==='stone'){const veins=Math.sin((u+v)*Math.PI*6+noise(u,v,8,s.seed)*4);detail=.075*veins+.18*macro+.09*grain;rough=.30*veins+.17*grain;}
      else{detail=.10*macro+.055*grain;rough=.22*grain+.15*macro;}
      const k=(j*size+i)*4;for(let c=0;c<3;c++){color[k+c]=Math.round(clamp(s.rgb[c]*(1+detail),0,255));bump[k+c]=Math.round(clamp(128+100*rough,0,255));}color[k+3]=255;bump[k+3]=255;
    }
    function tex(data,colorSpace){const t=new T.DataTexture(data,size,size,T.RGBAFormat,T.UnsignedByteType);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=colorSpace;t.needsUpdate=true;return t}
    out[name]=new T.MeshStandardMaterial({name:'original-'+name,map:tex(color,T.SRGBColorSpace),bumpMap:tex(bump,T.NoColorSpace),bumpScale:s.scale,roughness:s.rough,metalness:0,side:name==='canvas'||name==='red'||name==='violet'?T.DoubleSide:T.FrontSide});
  }
  out.rope=new T.MeshStandardMaterial({name:'rope',color:0x736047,roughness:.99});
  out.dark=new T.MeshStandardMaterial({name:'dark-ink',color:0x53432f,roughness:.96});
  out.brass=new T.MeshStandardMaterial({name:'aged-brass',color:0x99805b,roughness:.62,metalness:.3});
  out.lightStone=new T.MeshStandardMaterial({name:'light-stone',color:0xe9dfca,roughness:.82});
  return out;
}
function footingPlan(v,ground){const samples=[];for(const x of [-2.4,0,2.4])for(const z of [-1.9,0,1.9]){const p=worldFromLocal(v,x,z),height=ground(p.x,p.z);if(!Number.isFinite(height))throw new RangeError('terrain invalide');samples.push(height)}const max=Math.max(...samples),min=Math.min(...samples);if(max-min>.9)throw new RangeError('terrain trop pentu pour cet atelier fictif');return {baseY:max+.08,min,max,relief:max-min}}
export function makeGroundPlan(v,ground){const f=footingPlan(v,ground),actor=vendorActorPosition(v);return {...f,actor:{...actor,y:ground(actor.x,actor.z)}}}
function canopyGeo(width,depth){const g=new THREE.PlaneGeometry(width,depth,40,28);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),ridge=.18*(1-Math.abs(z)/(depth*.5)),sag=.055*Math.sin(x*12+z*2.7)+.018*Math.cos(x*21-z*3.4);p.setY(i,2.81+ridge+sag)}p.needsUpdate=true;g.computeVertexNormals();return g}
function fabricBand(width,sideZ){const g=new THREE.PlaneGeometry(width,.36,40,6);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setY(i,y+2.67+.025*Math.cos(x*8));p.setZ(i,sideZ+.017*Math.sin(x*14+y*7));}p.needsUpdate=true;g.computeVertexNormals();return g}
// Original hollow boat study. It is not a scan or replica of an identified artifact.
function boatHull(){const pos=[],uv=[],idx=[],rows=12,cols=12;for(let inner=0;inner<2;inner++)for(let i=0;i<=rows;i++){const a=i/rows,f=Math.sin(Math.PI*a),x=(a-.5)*.84,r=Math.max(.014,.14*f);for(let j=0;j<=cols;j++){const v=j/cols,t=(v-.5)*Math.PI;const y=.15+.05*Math.pow(Math.abs(a-.5)*2,2)-.13*Math.cos(t)*(inner?.81:1);pos.push(x,y,r*Math.sin(t)*(inner?.84:1));uv.push(a,v)}}const stride=cols+1,off=(rows+1)*stride;for(let inner=0;inner<2;inner++)for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=inner*off+i*stride+j,b=a+stride;if(!inner)idx.push(a,b,a+1,b,b+1,a+1);else idx.push(a,a+1,b,b,a+1,b+1)}for(let i=0;i<rows;i++)for(const j of [0,cols]){const a=i*stride+j,b=a+stride;idx.push(a,a+off,b,b,a+off,b+off)}for(const i of [0,rows])for(let j=0;j<cols;j++){let a=i*stride+j;idx.push(a,a+1,a+off,a+1,a+off+1,a+off)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
export function attachVendor(scene,ground,v,{mobile=true}={}){
  if(!v||v.site!=='giza'||!v.ready)throw new TypeError('atelier non intégré');
  if(!scene?.add||typeof ground!=='function')throw new TypeError('scene et terrain requis');
  const plan=makeGroundPlan(v,ground);if(!Number.isFinite(plan.actor.y))throw new RangeError('terrain acteur invalide');
  const root=new THREE.Group();root.name='Atelier fictif · créations virtuelles';root.position.set(v.position.x,plan.baseY,v.position.z);root.rotation.y=v.position.yaw;
  const mats=materialMaps(THREE,{size:mobile?128:256}),batches=new Map(),tmp=new THREE.Object3D();
  const featureNames=new Set();
  function part(geometry,material,x,y,z,rx=0,ry=0,rz=0,name){tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(1,1,1);tmp.updateMatrix();geometry.applyMatrix4(tmp.matrix);const productId=productForPart(name),key=material+'|'+(productId||'structure');if(!batches.has(key))batches.set(key,{material,productId,geometries:[],parts:new Set()});const b=batches.get(key);b.geometries.push(geometry.index?geometry.toNonIndexed():geometry);if(geometry.index)geometry.dispose();if(name){b.parts.add(name);featureNames.add(name)}}
  const box=(a,b,c,x,y,z,m,name)=>part(new THREE.BoxGeometry(a,b,c),m,x,y,z,0,0,0,name);
  const round=(a,b,c,x,y,z,m,r=.012,name)=>part(new RoundedBoxGeometry(a,b,c,1,r),m,x,y,z,0,0,0,name);
  const cyl=(r1,r2,h,x,y,z,m,n=12,name)=>part(new THREE.CylinderGeometry(r1,r2,h,n),m,x,y,z,0,0,0,name);
  const rod=(a,b,r,m,name)=>{const head=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(head);const geo=new THREE.CylinderGeometry(r,r,delta.length(),8);geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));part(geo,m,...head.add(end).multiplyScalar(.5).toArray(),0,0,0,name)};
  // Footings sit on locally sampled terrain, with a level low deck above them.
  for(const x of [-2.22,2.22])for(const z of [-1.62,1.62]){const p=worldFromLocal(v,x,z),h=plan.baseY-ground(p.x,p.z);box(.33,Math.max(.14,h+.10),.33,x,-h/2,z,'stone','footing');box(.135,2.95,.135,x,1.47,z,'wood','uprights');}
  for(let i=0;i<18;i++)box(.26,.09,3.54,-2.21+i*.26,.025,0,'wood','deckboards');
  for(const z of [-1.62,1.62])box(4.66,.155,.14,0,2.69,z,'wood','canopy-frame');
  for(const x of [-2.22,2.22]){box(.14,.155,3.48,x,2.69,0,'wood','canopy-frame');for(const z of [-1.62,1.62])rod([x,2.17,z],[x*.8,2.68,z],.035,'wood','corner-brace')}
  part(canopyGeo(4.9,3.9),'canvas',0,0,0,0,0,0,'cloth-canopy');
  for(const z of [-1.94,1.94]){part(fabricBand(4.9,z),'red',0,0,0,0,0,0,'cloth-valance');for(let i=0;i<31;i++)rod([-2.36+i*.155,2.49,z],[-2.35+i*.155,2.39,z+.008*Math.sin(i)],.006,'rope','tassels')}
  // Narrow woven stripes on the two valances, deliberate contemporary motif.
  for(let i=0;i<20;i++)for(const z of [-1.954,1.954])box(.04,.27,.005,-2.28+i*.24,2.68,z,i%5===0?'violet':'canvas','woven-stripes');
  // Two display surfaces: a slatted counter and covered side shelving.
  for(const x of [-1.55,1.55])for(const z of [-.79,.65])box(.105,1.00,.105,x,.55,z,'wood','counter-legs');
  box(3.42,.10,1.69,0,1.05,-.07,'wood','countertop');box(3.34,.025,1.62,0,1.113,-.07,'canvas','counter-cloth');
  box(3.35,.105,.07,0,.49,.73,'wood','counter-rail');for(let i=0;i<20;i++)box(.10,.82,.055,-1.55+i*.164,.60,.79,'wood','counter-slats');
  box(1.0,.09,.63,-1.62,.50,-1.10,'wood','shelf');box(1.0,.09,.63,-1.62,1.03,-1.10,'wood','shelf');
  // Rolled display paper and wooden crates. No packaging or genuine trade marks.
  for(const x of [-1.55,1.55]){box(.48,.33,.40,x,.216,-1.15,'wood','storage-crate');for(const z of [-1.32,-.98])box(.47,.055,.022,x,.27,z,'dark','crate-rail')}
  for(let i=0;i<3;i++){part(new THREE.CylinderGeometry(.032,.032,.31,12),'paper',.83+i*.10,1.19,-.36,0,0,Math.PI/2,'paper-rolls');part(new THREE.TorusGeometry(.035,.006,6,12),'rope',.83+i*.10,1.19,-.36,0,Math.PI/2,0,'paper-ties')}
  // Product 1: a tactile contemporary masonry study, sixteen chamfered pieces.
  const studyX=-1.05,studyZ=-.18;box(.82,.045,.58,studyX,1.15,studyZ,'wood','stone-study');
  for(let level=0;level<4;level++){const n=4-level;for(let row=0;row<Math.max(1,3-level);row++)for(let i=0;i<n;i++){const x=studyX+(i-(n-1)/2)*.16,z=studyZ+(row-(Math.max(1,3-level)-1)/2)*.16;round(.148,.095,.148,x,1.22+level*.095,z,'stone',.009,'stone-study')}}
  // Product 2: original paper cards with relief-printed mountain silhouettes.
  for(let i=0;i<4;i++){const x=-.12+i*.22,z=.45;box(.19,.012,.26,x,1.135,z,'paper','picture-card');for(let j=0;j<3;j++){const h=.045+j*.006,g=new THREE.ConeGeometry(.035+j*.006,.006,4);part(g,j%2?'red':'dark',x-.053+j*.047,1.147,z-.024+j*.012,0,Math.PI/4,0,'picture-card')}box(.13,.006,.008,x,1.147,z+.078,'violet','picture-card');}
  // Product 3: hand-carved form study, hollow shell and rounded support.
  box(.93,.04,.43,.98,1.151,.18,'wood','boat-study');part(boatHull(),'stone',.98,1.17,.18,0,0,0,'boat-study');
  // Contemporary ceramic-form studies and containers give the shelf a lived-in look.
  const vaseProfile=[new THREE.Vector2(.03,0),new THREE.Vector2(.095,.015),new THREE.Vector2(.105,.1),new THREE.Vector2(.067,.18),new THREE.Vector2(.053,.21),new THREE.Vector2(.068,.22),new THREE.Vector2(.056,.23),new THREE.Vector2(.044,.21),new THREE.Vector2(.049,.18),new THREE.Vector2(.079,.095),new THREE.Vector2(.027,.025)];
  for(let i=0;i<3;i++){part(new THREE.LatheGeometry(vaseProfile,mobile?14:22),'stone',-1.86+i*.23,.56,-1.11,0,0,0,'shelf-vessels');part(new THREE.TorusGeometry(.101,.008,6,14),'red',-1.86+i*.23,.67,-1.11,Math.PI/2,0,0,'shelf-vessels')}
  // Small unpriced contemporary violet plaque, no logo or fictional ancient lettering.
  box(.65,.23,.05,1.41,2.38,1.65,'violet','plaque');for(let i=0;i<3;i++)box(.35-i*.055,.015,.013,1.41,2.32+i*.05,1.685,'canvas','plaque');
  // One merged draw per material; preserve part IDs for CPU validation.
  let triangles=0,drawCalls=0;for(const [key,b] of batches){const name=b.material;const g=mergeGeometries(b.geometries,false);for(const q of b.geometries)q.dispose();if(!g)throw new Error('incompatible geometry '+name);g.computeBoundingBox();g.computeBoundingSphere();const m=new THREE.Mesh(g,mats[name]);m.castShadow=true;m.receiveShadow=true;m.name='atelier-'+key;m.userData.partNames=[...b.parts];if(b.productId)m.userData.vendorProductId=b.productId;root.add(m);triangles+=(g.index?.count||g.attributes.position.count)/3;drawCalls++}
  root.updateMatrixWorld(true);scene.add(root);
  const collision=Object.freeze({x:v.position.x,z:v.position.z,w:v.collision.w,d:v.collision.d});
  const actorPosition=Object.freeze(plan.actor);const metrics=Object.freeze({triangles,drawCalls,textureSize:mobile?128:256,textures:Object.values(mats).flatMap(m=>[m.map,m.bumpMap]).filter(Boolean).length,relief:plan.relief,parts:Object.freeze([...featureNames])});
  let disposed=false;
  return Object.freeze({group:root,collision,actorPosition,metrics,dispose(){if(disposed)return;disposed=true;root.removeFromParent();root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});for(const m of Object.values(mats)){m.map?.dispose();m.bumpMap?.dispose();m.dispose()}}});
}
