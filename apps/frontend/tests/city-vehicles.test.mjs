import test from 'node:test';
import assert from 'node:assert/strict';
import {vehicleMesh} from '../public/game/city-vehicles.mjs';
import {CAR_RADIUS} from '../public/game/city-motion.mjs';

function collector(){
 return {p:[],mat:[],tri(a,b,c,col){this.p.push(...a,...b,...c);this.mat.push(col.material[0]);},
  quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col);},
  box(x,y,z,w,h,d,col){
   const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2];
   const top=p=>[p[0],p[1]+h,p[2]],A=top(a),B=top(b),C=top(c),E=top(e);
   for(const q of [[a,b,B,A],[b,c,C,B],[c,e,E,C],[e,a,A,E],[A,B,C,E],[e,c,b,a]])this.quad(...q,col);
  },
  prism(x,y,z,r,h,col,n,t=r){
   for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n, P=(angle,r,Y)=>[x+r*Math.cos(angle),Y,z+r*Math.sin(angle)];
    this.quad(P(a,r,y),P(b,r,y),P(b,t,y+h),P(a,t,y+h),col);
    this.tri([x,y+h,z],P(a,t,y+h),P(b,t,y+h),col);
   }
  }};
}
test('vehicles keep four wheels, headlamps, bounded materials and a lower-triangle distance tier',()=>{
 const center={x:0,z:0,heading:0},color=[.23,.42,.49];
 for(const utility of [false,true]){
  const near=collector(),far=collector();
  assert.equal(vehicleMesh(near,center,color,{detail:true,utility}),near.p.length/9);
  vehicleMesh(far,center,color,{detail:false,utility});
  assert(near.p.length/9<800 && far.p.length<near.p.length*.76, [near.p.length/9,far.p.length/9].join('/'));
  for(const a of [near,far]){
   assert(a.p.every(Number.isFinite));
   assert(a.mat.includes(1)&&a.mat.includes(3)&&a.mat.includes(4)&&a.mat.includes(6));
   for(let i=0;i<a.p.length;i+=3)assert(Math.hypot(a.p[i],a.p[i+2])<=CAR_RADIUS&&a.p[i+1]>=-1e-8);
   for(const x of [-1,1])for(const z of [-1,1]){
    assert(a.p.some((p,i)=>i%3===0&&p*x>.85&&a.p[i+1]<.04&&a.p[i+2]*z>.98),'a tire reaches the road in each quadrant');
   }
  }
  const rotated=collector();vehicleMesh(rotated,{x:10,z:-7,heading:Math.PI/2},color,{detail:true,utility});
  for(let i=0;i<rotated.p.length;i+=3)assert(Math.abs(rotated.p[i]-(10-near.p[i+2]))<1e-8&&Math.abs(rotated.p[i+2]-(-7+near.p[i]))<1e-8);
  assert(Math.max(...near.p.filter((_,i)=>i%3===1))>=(utility?1.38:1.2));
 }
});

test('turn indication renders only the selected side while respecting the geometry budget',()=>{
 const at={x:0,z:0,heading:0},color=[.23,.42,.49];
 const off=collector(),on=collector(),unlit=collector();
 vehicleMesh(off,at,color,{signal:1,blink:false});
 vehicleMesh(on,at,color,{signal:1,blink:true});
 vehicleMesh(unlit,at,color,{signal:0,blink:true});
 assert.equal(off.p.length,unlit.p.length);
 assert.equal(on.p.length/9,off.p.length/9+4);
 assert(on.p.length/9<800);
});

test('hood and side normals are unit length, upward at the bonnet, rotate with vehicle',()=>{
 const full=collector(),rotated=collector(),far=collector(),color=[.23,.42,.49];
 vehicleMesh(full,{x:0,z:0,heading:0},color);
 vehicleMesh(rotated,{x:1,z:2,heading:Math.PI/2},color);
 vehicleMesh(far,{x:0,z:0,heading:0},color,{detail:false});
 assert.equal(far.normalOverrides,undefined);
 const a=full.normalOverrides[0],b=rotated.normalOverrides[0];
 assert.equal(a.start,0);assert(a.normals.length>1000&&a.normals.length<full.p.length);
 assert(a.normals.some((v,i)=>i%3===1&&v>.98));
 assert.equal(full.normalOverrides.length,5,'four optical surface patches plus hood');
 for(const [i,p] of full.normalOverrides.entries()){
  const q=rotated.normalOverrides[i];assert(p.start+p.normals.length<=full.p.length);
  if(i)assert(p.start>=full.normalOverrides[i-1].start+full.normalOverrides[i-1].normals.length);
  for(let j=0;j<p.normals.length;j+=3){const [x,y,z]=p.normals.slice(j,j+3);assert(Math.abs(Math.hypot(x,y,z)-1)<1e-6);assert(Math.abs(q.normals[j]+z)<1e-6&&Math.abs(q.normals[j+1]-y)<1e-6&&Math.abs(q.normals[j+2]-x)<1e-6);}
 }
 for(let i=0;i<a.normals.length;i+=3){
  const [x,y,z]=a.normals.slice(i,i+3);
  assert(Math.abs(Math.hypot(x,y,z)-1)<1e-6);
  assert(Math.abs(b.normals[i]+z)<1e-6 && Math.abs(b.normals[i+1]-y)<1e-6 && Math.abs(b.normals[i+2]-x)<1e-6);
 }
});

test('touring, utility and hatch are distinct body shells in both distance tiers',()=>{
 const color=[.23,.42,.49],center={x:0,z:0,heading:0};
 for(const detail of [true,false]){
  const cars=[{id:0},{id:1,utility:true},{id:2}].map(({id,utility})=>{
   const m=collector();const n=vehicleMesh(m,{...center,id},color,{detail,utility});
   assert(n<=(detail?782:450));
   assert(m.p.every(Number.isFinite));
   for(let i=0;i<m.p.length;i+=3)assert(Math.hypot(m.p[i],m.p[i+2])<=CAR_RADIUS&&m.p[i+1]>=-1e-8);
   return m;
  });
  const roof=m=>Math.max(...m.p.filter((_,i)=>i%3===1));
  assert(roof(cars[0])<roof(cars[2])&&roof(cars[2])<roof(cars[1]));
  assert.notDeepEqual(cars[0].p,cars[1].p);
  assert.notDeepEqual(cars[0].p,cars[2].p);
  const rear=m=>Math.max(...m.p.filter((_,i)=>i%3===2));
  assert(rear(cars[2])<rear(cars[0])-.08,'hatch has shorter rear overhang');
  const bonnet=m=>Math.max(...m.p.filter((_,i)=>i%3===1&&m.p[i+1]<-1.32));
  assert(bonnet(cars[1])>bonnet(cars[0])+.07,'utility has real taller belt/body');
  console.log('fleet triangles',detail?'near':'far',cars.map(c=>c.p.length/9));
 }
});

test('headlights and brake lenses occupy the end caps; real wheel rings retain four road contacts',()=>{
 const m=collector();vehicleMesh(m,{x:0,z:0,heading:0},[.23,.42,.49],{detail:true,braking:true});
 const vertices=material=>m.p.reduce((out,x,i)=>{if(i%3===0&&m.mat[Math.floor(i/9)]===material)out.push(m.p.slice(i,i+3));return out},[]);
 const lamps=vertices(6);
 assert(lamps.length>=12&&lamps.some(p=>p[2]<-1.83)&&lamps.some(p=>p[2]>1.84));
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const pts=vertices(1).filter(([x,y,z])=>sx*x>.75&&sz*z>.8&&y<.7);
  assert(pts.some(([,y])=>y<.003),'tire contact');
  assert(pts.some(([x,y])=>sx*x>1&&y>.20&&y<.6),'outer rubber sidewall');
 }
});
