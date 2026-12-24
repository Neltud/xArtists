// Pure, fail-closed registry for incremental, source-authenticated pedestrian
// territories. This does not alter canonical destinations, cadastre or roads.
// The first supported shape is a contiguous axial lane, not arbitrary polygons.
const LIMIT=Object.freeze({records:32,segments:64,step:16,totalLength:512,span:512,worldSpan:2048,chunkTriangles:3000,chunkBytes:2400000});
const DAY=86400000,EPS=1e-6,ID=/^[a-z0-9][a-z0-9-]{0,62}$/,SHA=/^[a-f0-9]{64}$/;
export const territoryLimits=LIMIT;
const finite=n=>Number.isFinite(n);
const point=p=>p&&finite(p.x)&&finite(p.z);
const rect=a=>Array.isArray(a)&&a.length===4&&a.every(finite)&&a[0]<a[2]&&a[1]<a[3]&&a[2]-a[0]<=LIMIT.worldSpan&&a[3]-a[1]<=LIMIT.worldSpan;
const contains=(a,p,r=0)=>p.x-r>=a[0]-EPS&&p.x+r<=a[2]+EPS&&p.z-r>=a[1]-EPS&&p.z+r<=a[3]+EPS;
const positiveOverlap=(a,b)=>a[0]<b[2]-EPS&&a[2]>b[0]+EPS&&a[1]<b[3]-EPS&&a[3]>b[1]+EPS;
const union=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])];
const diskTouches=(p,r,a)=>Math.hypot(p.x-Math.max(a[0],Math.min(a[2],p.x)),p.z-Math.max(a[1],Math.min(a[3],p.z)))<=r+EPS;
const check=(condition,message)=>{if(!condition)throw Error('Territory registry: '+message);};
const freezePoint=p=>Object.freeze({x:p.x,z:p.z});
function parseDate(date){
 if(date instanceof Date)return finite(date.getTime())?date.getTime():null;
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return null;
 const n=Date.parse(date+'T00:00:00Z');return finite(n)&&new Date(n).toISOString().slice(0,10)===date?n:null;
}
function safeAsset(asset){return typeof asset==='string'&&/^\.\/art\/[a-zA-Z0-9._/-]+$/.test(asset)&&!asset.includes('..')&&!asset.includes('//');}
function roadRects(roads){
 return roads.flatMap(road=>{
  check(Array.isArray(road.path)&&road.path.length>=2&&finite(road.width)&&road.width>0,'invalid road');
  const radius=road.width/2+.75;
  return road.path.slice(1).map((b,i)=>{const a=road.path[i];check(a?.length===2&&b?.length===2&&[...a,...b].every(finite),'invalid road point');
   return {id:road.id,rect:[Math.min(a[0],b[0])-radius,Math.min(a[1],b[1])-radius,Math.max(a[0],b[0])+radius,Math.max(a[1],b[1])+radius]};
  });
 });
}
function activeRect(record,open){
 const a=record.rect.slice(),axis=record.axis==='x'?0:1,frontier=record.start+record.direction*record.step*open;
 if(record.direction===1)a[axis+2]=frontier;else a[axis]=frontier;
 return a;
}
function apronRect(record){
 const a=record.rect.slice(),axis=record.axis==='x'?0:1;
 if(record.direction===1)a[axis+2]=record.start;else a[axis]=record.start;
 return a;
}
function lockedRect(record,open){
 if(open===record.segments)return null;
 const a=record.rect.slice(),axis=record.axis==='x'?0:1,frontier=record.start+record.direction*record.step*open;
 if(record.direction===1)a[axis]=frontier;else a[axis+2]=frontier;
 return a;
}
function validateSource(source){
 check(source&&ID.test(source.id)&&typeof source.title==='string'&&source.title.trim().length>0&&source.title.length<=120&&SHA.test(source.sha256)&&safeAsset(source.asset),'invalid source identity');
 check(typeof source.attribution==='string'&&source.attribution.trim().length>0&&source.attribution.length<=240,'missing attribution');
 return Object.freeze({id:source.id,title:source.title,sha256:source.sha256,asset:source.asset,attribution:source.attribution});
}
export function createTerritoryRegistry({baseBounds,protectedRects=[],roads=[],authorizedSources=[],definitions=[]}){
 const base=[baseBounds?.minX,baseBounds?.minZ,baseBounds?.maxX,baseBounds?.maxZ];
 check(rect(base),'invalid base bounds');check(Array.isArray(definitions)&&definitions.length<=LIMIT.records,'record limit');
 const sources=new Map();for(const raw of authorizedSources){const s=validateSource(raw);check(!sources.has(s.id),'duplicate source');sources.set(s.id,s);}
 const protectedZones=[...protectedRects,...roadRects(roads)];
 for(const p of protectedZones)check(p&&rect(p.rect),'invalid protected footprint');
 const records=[],ids=new Set();let extent=base.slice();
 for(const d of definitions){
  check(d&&ID.test(d.id)&&!ids.has(d.id),'invalid/duplicate id');
  const source=sources.get(d.sourceId);check(source&&d.sourceSha256===source.sha256,'unapproved source identity');
  check(d.mode==='pedestrian','unsupported mobility');check(rect(d.rect)&&d.rect[2]-d.rect[0]<=LIMIT.span&&d.rect[3]-d.rect[1]<=LIMIT.span,'invalid/oversize rect');
  check(['x','z'].includes(d.axis)&&[-1,1].includes(d.direction),'axis/direction');
  check(finite(d.start)&&Number.isInteger(d.step)&&d.step>=2&&d.step<=LIMIT.step&&Number.isInteger(d.segments)&&d.segments>=1&&d.segments<=LIMIT.segments&&d.step*d.segments<=LIMIT.totalLength,'segment budget');
  check(finite(d.apron)&&d.apron>=2&&d.apron<=8,'entry apron');
  check(Number.isInteger(d.maxChunkTriangles)&&d.maxChunkTriangles>0&&d.maxChunkTriangles<=LIMIT.chunkTriangles&&Number.isInteger(d.maxChunkBytes)&&d.maxChunkBytes>=0&&d.maxChunkBytes<=LIMIT.chunkBytes,'chunk resource budget');
  const t0=parseDate(d.epoch);check(t0!==null,'UTC epoch');
  const k=d.axis==='x'?0:1,rear=d.start-d.direction*d.apron,front=d.start+d.direction*d.step*d.segments;
  check(Math.abs(d.rect[k]-Math.min(rear,front))<EPS&&Math.abs(d.rect[k+2]-Math.max(rear,front))<EPS,'lane span must match authored chunks');
  check(point(d.entry)&&point(d.returnPoint)&&contains(d.rect,d.entry,0),'entry/return coordinates');
  const first=activeRect(d,1);
  check(contains(first,d.entry,0),'entry is not open day one');
  // Return must be an existing base point, or on an explicitly earlier
  // completed territory. The bridge must overlap by >=1.5m to avoid disk
  // containment gaps at the seam (a lane is not an implicit teleporter).
  const previous=d.requires?records.find(r=>r.id===d.requires):null;
  check(!d.requires||previous,'unknown or forward dependency');
  if(previous){
   check(contains(previous.rect,d.returnPoint,.75),'return not on predecessor');
  }else check(contains(base,d.returnPoint,.75),'return outside base');
  const accessible=previous?previous.rect:base;
  check(positiveOverlap(first,accessible),'disconnected day-one territory');
  const intersection=[Math.max(first[0],accessible[0]),Math.max(first[1],accessible[1]),Math.min(first[2],accessible[2]),Math.min(first[3],accessible[3])];
  check(intersection[2]-intersection[0]>=1.5&&intersection[3]-intersection[1]>=1.5,'portal seam too narrow');
  check(Math.hypot(d.entry.x-d.returnPoint.x,d.entry.z-d.returnPoint.z)<=12,'entry/return not physically connected');
  for(const p of protectedZones)check(!positiveOverlap(d.rect,p.rect),'overlaps protected '+p.id);
  for(const p of records)if(positiveOverlap(d.rect,p.rect)){
   check(p===previous,'overlaps unrelated territory '+p.id);
   const overlap=[Math.max(d.rect[0],p.rect[0]),Math.max(d.rect[1],p.rect[1]),Math.min(d.rect[2],p.rect[2]),Math.min(d.rect[3],p.rect[3])],apron=apronRect(d);
   check(overlap[0]>=apron[0]-EPS&&overlap[1]>=apron[1]-EPS&&overlap[2]<=apron[2]+EPS&&overlap[3]<=apron[3]+EPS,'predecessor overlap outside seam apron');
  }
  const rec=Object.freeze({id:d.id,source,mode:d.mode,rect:Object.freeze(d.rect.slice()),axis:d.axis,direction:d.direction,start:d.start,step:d.step,segments:d.segments,apron:d.apron,epoch:d.epoch,t0,entry:freezePoint(d.entry),returnPoint:freezePoint(d.returnPoint),requires:d.requires??null,maxChunkTriangles:d.maxChunkTriangles,maxChunkBytes:d.maxChunkBytes});
  records.push(rec);ids.add(d.id);extent=union(extent,d.rect);check(rect(extent),'world extent budget');
 }
 const definitionsOut=Object.freeze(records),snapshots=new WeakSet();
 function snapshot(date=new Date()){
  const time=parseDate(date);
  const states=new Map();
  for(const record of records){
   const dep=record.requires?states.get(record.requires):null;
   const enabled=!record.requires||!!(dep?.enabled&&dep.open===dep.record.segments&&time!==null&&time>=record.t0);
   // Existing published pilot clamps invalid/pre-epoch dates to first segment.
   const open=enabled?Math.max(1,Math.min(record.segments,Math.floor(((time??record.t0)-record.t0)/DAY)+1)):0;
   states.set(record.id,Object.freeze({record,enabled,open,active:enabled?Object.freeze(activeRect(record,open)):null,locked:open<record.segments?Object.freeze(lockedRect(record,open)):null}));
  }
  const revision=records.map(r=>[r.id,r.source.sha256.slice(0,16),r.rect.join(','),r.axis,r.direction,r.start,r.step,r.segments,r.epoch,states.get(r.id).open].join(':')).join('|')||'empty';
  const result=Object.freeze({revision,territories:Object.freeze([...states.values()])});snapshots.add(result);return result;
 }
 function classify(p,r=0,mode='pedestrian',state=snapshot()){
  if(!snapshots.has(state)||!point(p)||!finite(r)||r<0||r>16||!['pedestrian','vehicle','flight'].includes(mode))return {kind:'invalid',blocked:true};
  // Whole locked terrain, not just narrow path centre, is reserved.
  for(const t of state.territories){
   if(t.locked&&diskTouches(p,r,t.locked))return {kind:'locked',territory:t.record.id,blocked:true};
   if((mode==='vehicle'||mode==='flight')&&diskTouches(p,r,t.record.rect))return {kind:mode+'-forbidden',territory:t.record.id,blocked:true};
  }
  for(const t of state.territories)if(t.active&&contains(t.active,p,r))return {kind:'territory',territory:t.record.id,blocked:false};
  if(contains(base,p,r))return {kind:'base',blocked:false};
  return {kind:'outside',blocked:true};
 }
 function suggestReturn(p,r=.65,state=snapshot()){
  if(!snapshots.has(state)||!point(p)||!finite(r)||r<0)return null;
  const found=classify(p,r,'pedestrian',state);
  if(!found.blocked)return null;
  const item=state.territories.find(t=>t.record.id===found.territory||diskTouches(p,r,t.record.rect));
  if(!item)return null;
  // A retired/locked predecessor returns via its own verified route to base.
  let returnPoint=item.record.returnPoint;
  for(let i=0;i<records.length;i++){
   const k=classify(returnPoint,r,'pedestrian',state);if(!k.blocked)return returnPoint;
   const predecessor=state.territories.find(t=>t.record.id===k.territory);if(!predecessor)break;
   returnPoint=predecessor.record.returnPoint;
  }
  return null; // host must verify actual collision, or use safe canonical fallback
 }
 return Object.freeze({records:definitionsOut,base:Object.freeze(base),extent:Object.freeze(extent),snapshot,classify,suggestReturn});
}
