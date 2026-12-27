import test from 'node:test';import assert from 'node:assert/strict';
import {vehicleHeroMesh,heroVehicleTargets,HERO_LIMIT,HERO_RANGE,HERO_TRIANGLE_LIMIT} from '../public/game/city-vehicle-hero.mjs';
import {vehicleMesh} from '../public/game/city-vehicles.mjs';import {CAR_RADIUS} from '../public/game/city-motion.mjs';
const collect=()=>({p:[],mat:[],colors:[],tri(a,b,c,col){this.p.push(...a,...b,...c);this.colors.push([...col]);this.mat.push(col.material[0]);},quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col);}});
const center={x:0,z:0,heading:0},color=[.23,.42,.49];
const render=(v,options={})=>{const m=collect();const n=vehicleHeroMesh(m,{...center,...v},color,options);return {m,n};};
test('hero variants stay inside existing collision envelope, four tire contacts, valid smooth unit normals and hard cap',()=>{
 for(const [id,utility] of [[0,false],[2,false],[1,true]]){const {m,n}=render({id},{utility});assert(n>1200&&n<=HERO_TRIANGLE_LIMIT&&n===m.p.length/9);assert(m.p.every(Number.isFinite));for(let i=0;i<m.p.length;i+=3)assert(Math.hypot(m.p[i],m.p[i+2])<=CAR_RADIUS&&m.p[i+1]>=-1e-8);const norm=m.normalOverrides[0].normals;assert.equal(norm.length,m.p.length);for(let i=0;i<norm.length;i+=3)assert(Math.abs(Math.hypot(norm[i],norm[i+1],norm[i+2])-1)<1e-6);for(const sx of [-1,1])for(const sz of [-1,1])assert(m.p.some((x,i)=>i%3===0&&sx*x>.75&&sz*m.p[i+2]>.85&&m.p[i+1]<.002));assert(m.mat.includes(17)&&m.mat.includes(4)&&m.mat.includes(3)&&m.mat.includes(6));}
});
test('rotating a hero model rotates every position and unit normal; three real silhouettes',()=>{const a=render({id:0}).m,r=render({id:0,x:5,z:7,heading:Math.PI/2}).m;for(let i=0;i<a.p.length;i+=3){assert(Math.abs(r.p[i]-(5-a.p[i+2]))<1e-8&&Math.abs(r.p[i+2]-(7+a.p[i]))<1e-8);const A=a.normalOverrides[0].normals,B=r.normalOverrides[0].normals;assert(Math.abs(B[i]+A[i+2])<1e-6&&Math.abs(B[i+2]-A[i])<1e-6);}const height=m=>Math.max(...m.p.filter((_,i)=>i%3===1));assert(height(a)<height(render({id:2}).m)&&height(render({id:2}).m)<height(render({id:1},{utility:true}).m));});
test('hero selection is bounded to the nearest car, never enabled in performance mode',()=>{const car={x:1,z:0},a={x:3,z:0},b={x:2,z:0},far={x:HERO_RANGE+1,z:0},invalid={x:NaN,z:0};assert.deepEqual([...heroVehicleTargets(car,[a,b,far,invalid],center,true)],[car]);assert.equal(heroVehicleTargets(car,[a,b],center,false).size,0);assert.equal(HERO_LIMIT,1);});
test('turn and brake change materials only, geometry stable and default tiers untouched',()=>{const off=render({id:0}).m,on=render({id:0},{braking:true,signal:1,blink:true}).m;assert.deepEqual(off.p,on.p);assert.notDeepEqual(off.colors,on.colors);const near=collect(),far=collect();vehicleMesh(near,center,color,{detail:true});vehicleMesh(far,center,color,{detail:false});assert.equal(near.p.length/9,782);assert.equal(far.p.length/9,450);assert(HERO_LIMIT*(HERO_TRIANGLE_LIMIT-782)<=1318);});
test('native rendering fast path preserves every position, material triplet and normal of collector fallback',()=>{
 const v={...center,id:0,heading:.4},slow=collect(),fast={p:[],c:[],mat:[],tri(){throw Error('fast path unexpectedly used generic triangles')}};vehicleHeroMesh(slow,v,color);vehicleHeroMesh(fast,v,color);assert.deepEqual(fast.p,slow.p);assert.equal(fast.c.length,fast.p.length);assert.equal(fast.mat.length,fast.p.length);for(let i=0;i<slow.mat.length;i++){assert.deepEqual(fast.c.slice(i*9,i*9+3),slow.colors[i]);assert.equal(fast.mat[i*9],slow.mat[i]);}assert.deepEqual(fast.normalOverrides[0].normals,slow.normalOverrides[0].normals);
});
test('original player sports EV has low roof, distinct body, visible metal and bounded four wheel contacts',()=>{
 const {m,n}=render({}),touring=render({id:0}).m;
 const roof=q=>Math.max(...q.p.filter((_,i)=>i%3===1));
 assert(roof(m)<roof(touring)-.13);assert.notDeepEqual(m.p,touring.p);
 assert(n>1200&&n<=HERO_TRIANGLE_LIMIT&&n===m.p.length/9);
 for(let i=0;i<m.p.length;i+=3)assert(Math.hypot(m.p[i],m.p[i+2])<=CAR_RADIUS&&m.p[i+1]>=-1e-8);
 const norm=m.normalOverrides[0].normals;assert.equal(norm.length,m.p.length);
 for(let i=0;i<norm.length;i+=3)assert(Math.abs(Math.hypot(norm[i],norm[i+1],norm[i+2])-1)<1e-6);
 for(const sx of [-1,1])for(const sz of [-1,1])assert(m.p.some((x,i)=>i%3===0&&sx*x>.75&&sz*m.p[i+2]>.85&&m.p[i+1]<.002));
 assert(m.colors.some(c=>Math.abs(c[0]-.67)<1e-8&&Math.abs(c[1]-.66)<1e-8&&Math.abs(c[2]-.61)<1e-8),'distinct titanium-style trim');
 assert(m.colors.some(c=>Math.abs(c[0]-.026)<1e-8&&Math.abs(c[1]-.028)<1e-8&&Math.abs(c[2]-.031)<1e-8),'original geometric tread accents');
});
test('sports EV remains deterministic in native and collector rendering, braking changes only material',()=>{
 const v={...center,x:2,z:5,heading:.73},slow=collect(),fast={p:[],c:[],mat:[],tri(){throw Error('fast path unexpectedly used generic triangles')}};
 const n=vehicleHeroMesh(slow,v,color),nn=vehicleHeroMesh(fast,v,color,{braking:true});assert.equal(n,nn);assert.deepEqual(fast.p,slow.p);
 assert.deepEqual(fast.normalOverrides[0].normals,slow.normalOverrides[0].normals);
 assert.notDeepEqual(fast.c,slow.colors.flatMap(c=>[...c,...c,...c]));
});
