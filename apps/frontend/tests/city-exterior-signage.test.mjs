import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings,roads,blocked,blockedVehicle} from '../public/game/city-map.mjs';
import {shoppingSites,addShoppingBuilding} from '../public/game/city-shopping.mjs';
import {signPixels} from '../public/game/city-retail.mjs';
import {signatureBuilding} from '../public/game/city-signature.mjs';
import {addHatomArchitecture} from '../public/game/city-hatom-architecture.mjs';
import {addLibraryExterior} from '../public/game/city-library.mjs';
import {plaqueRect,adRectangles,plaqueContent,plaquePalette,plaquePalettes,placeholderContent,exteriorSignagePanels,addAdvertisingMounts,drawExteriorSignage} from '../public/game/city-exterior-signage.mjs';
import {screenVertices} from '../public/game/city-market-screen.mjs';
const m=(p=[])=>({p,tri(a,b,c){p.push(...a,...b,...c)},quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d)},box(x,y,z,w,h,d){const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],top=v=>[v[0],v[1]+h,v[2]];for(let [q,r] of [[a,b],[b,c],[c,e],[e,a]])this.quad(q,r,top(r),top(q));this.quad(top(a),top(b),top(c),top(e));},prism(x,y,z,r,h,c,n=12,t=r){for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,P=(a,r,y)=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r];this.quad(P(a,r,y),P(b,r,y),P(b,t,y+h),P(a,t,y+h));}}});
function meshFor(b){const q=m();if(addHatomArchitecture(q,b)||addLibraryExterior(q,b))return q.p;if(b.service){addShoppingBuilding(q,b,c=>c,signPixels);return q.p;}const g=signatureBuilding(b);for(const part of g.parts)for(const i of part.i)q.p.push(part.p[i*3]+b.x,part.p[i*3+1],part.p[i*3+2]+b.z);return q.p;}
function obstructed(p,r,x,y){for(let i=0;i<p.length;i+=9){const [a,b,z,A,B,Z,c,d,t]=p.slice(i,i+9);const u=A-a,v=B-b,w=c-a,e=d-b,det=u*e-v*w;if(Math.abs(det)<1e-8)continue;const q=((x-a)*e-(y-b)*w)/det,s=(u*(y-b)-v*(x-a))/det;if(q>=0&&s>=0&&q+s<=1&&(z+(Z-z)*q+(t-z)*s-r.z)*r.facing>1e-5)return true;}return false;}
test('all 47 original plaques plus 4 retail plaques remain fixed to actual named facade wall: 765 rays clear',()=>{
 const places=[...buildings.filter(b=>b.id!=='venues'),...shoppingSites];assert.equal(places.length,51);
 for(const b of places){const r=plaqueRect(b),p=meshFor(b);assert.equal(plaqueContent(b).name,b.name);assert(r.x+r.w/2<b.door.x-1.0);assert(r.z-(b.z+b.depth*.5)<.21);
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)assert(!obstructed(p,r,r.x+(i/4-.5)*r.w*.8,r.y+(j+.5)/3*r.h),b.id);
 }
});
function dist(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);}
test('two actual advertising boards on Maison des médias, facade clearance, no road/door blockage, readable reverse orientation',()=>{
 const b=buildings.find(b=>b.id==='ads'),rects=adRectangles(b),p=meshFor(b),q=m();assert.equal(rects.length,2);addAdvertisingMounts(q,b,c=>c,signPixels);assert(q.p.length>0&&q.p.every(Number.isFinite));
 assert.equal(buildings.flatMap(adRectangles).length,2);assert.equal(buildings.length,48);assert.equal(roads.length,12);
 for(const r of rects){
  assert(r.y-.055>2.9);assert(Math.abs(r.x-b.door.x)-r.w/2>1.45);
  for(let i=0;i<9;i++){const x=r.x+(i/8-.5)*r.w;for(const road of roads)for(let k=1;k<road.path.length;k++)assert(dist(x,r.z,road.path[k-1],road.path[k])>road.width/2+.1,road.id);for(let j=0;j<5;j++)assert(!obstructed(p,r,x,r.y+(j+.5)/5*r.h));}
  const vertices=screenVertices(r);assert.equal(Math.sign(vertices[5]-vertices[0]),r.facing);
  assert(!blocked(b.door.x,b.door.z));assert(blockedVehicle(b.door.x,b.door.z));
 }
 assert.match(placeholderContent.caption,/Aucun annonceur/);
});
test('bounded static texture draw list, nearby and front-facing; no network or market data',()=>{
 for(const b of buildings){const eye=[b.door.x,1.8,b.door.z+2],list=exteriorSignagePanels(buildings,shoppingSites,eye);assert(list.length<=8);for(const {rect,signage} of list){assert((eye[2]-rect.z)*rect.facing>0);assert(Math.hypot(eye[0]-rect.x,eye[2]-rect.z)<36);assert(['ad-placeholder','wayfinding'].includes(signage.kind));}}
 for(const r of adRectangles(buildings.find(b=>b.id==='ads'))){const list=exteriorSignagePanels(buildings,shoppingSites,[r.x,1.8,r.z+3*r.facing]);assert(list.some(p=>p.signage.kind==='ad-placeholder'&&p.rect.facing===r.facing));}
 assert.deepEqual(exteriorSignagePanels(buildings,shoppingSites,[0,NaN,0]),[]);
});
test('real Canvas draw instructions retain complete original French names and explicit no-advertiser placeholder',()=>{
 const ctx={font:'',textAlign:'',textBaseline:'',fillStyle:'',strokeStyle:'',lineWidth:1,clearRect(){},fillRect(){},strokeRect(){},measureText(s){return {width:s.length*parseInt(this.font.match(/(\d+)px/)?.[1]||35)*.56}},texts:[],fillText(s,x,y,max){this.texts.push(s);assert(x===256&&y>0&&y<256&&(max===undefined||max<=462))}};
 for(const b of [...buildings,...shoppingSites]){ctx.texts=[];drawExteriorSignage(ctx,plaqueContent(b));assert.equal(ctx.texts.slice(1,-1).join(' '),b.name,b.id);}
 ctx.texts=[];drawExteriorSignage(ctx,placeholderContent);assert(ctx.texts.includes('VOTRE ANNONCE'));assert(ctx.texts.includes('ICI'));assert(ctx.texts.some(x=>x.includes('Aucune réservation')));
});

test('nearby plaques resolve only visible places, preserve generic fallback and bound localized text',()=>{
 const b=buildings.find(b=>b.id==='museum'),eye=[b.door.x,1.8,b.door.z+2],seen=[];
 const list=exteriorSignagePanels(buildings,shoppingSites,eye,p=>{seen.push(p.id);return {name:p.id==='museum'?'美术馆与文化收藏展示中心':'',subtitle:'文化',caption:'艺术作品的来源与历史'};});
 assert(seen.length>0&&seen.length<=8);const museum=list.find(p=>p.symbol==='sign-place-museum');assert(museum);assert.equal(museum.signage.caption,'艺术作品的来源与历史');
 const texts=[],ctx={font:'',clearRect(){},fillRect(){},strokeRect(){},measureText(s){return {width:Array.from(s).length*40}},fillText(s,x,y,max){texts.push(s);assert(max<=462)}};
 drawExteriorSignage(ctx,museum.signage);assert.equal(texts.slice(1,-1).join(''),museum.signage.name);assert.equal(texts.at(-1),museum.signage.caption);
 assert.equal(plaqueContent(b,{}).name,b.name);assert.equal(plaqueContent(b,{}).caption,plaqueContent(b).caption);
});

test('six district palettes and fallback keep high text contrast with no additional geometry',()=>{
 const luma=hex=>{const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return r*.2126+g*.7152+b*.0722};
 const contrast=(a,b)=>{const x=luma(a),y=luma(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
 assert.equal(Object.keys(plaquePalettes).length,7);
 assert.equal(new Set(Object.values(plaquePalettes).map(v=>v.background)).size,7);
 for(const theme of Object.values(plaquePalettes))for(const ink of [theme.accent,theme.name,theme.caption])assert(contrast(ink,theme.background)>=7);
 assert.equal(plaquePalette('__proto__'),plaquePalettes.neutral);
 for(const b of buildings)assert.equal(plaquePalette(plaqueContent(b).group),plaquePalettes[b.group]);
});
test('optimized candidate selection returns identical nearest panels as full distance reference',()=>{
 const places=[...buildings.filter(b=>b.id!=='venues'),...shoppingSites],all=places.flatMap(b=>[{symbol:'sign-place-'+b.id,rect:plaqueRect(b)},...adRectangles(b).map((rect,i)=>({symbol:'sign-placeholder-'+i,rect}))]);
 for(const b of buildings)for(const dz of [-5,2,25]){
  const eye=[b.door.x,1.8,b.door.z+dz],d=p=>Math.hypot(eye[0]-p.rect.x,eye[2]-p.rect.z);
  const expected=all.filter(p=>(eye[2]-p.rect.z)*p.rect.facing>0&&d(p)<36).sort((a,b)=>d(a)-d(b)).slice(0,8).map(p=>p.symbol);
  assert.deepEqual(exteriorSignagePanels(buildings,shoppingSites,eye).map(p=>p.symbol),expected);
 }
});
