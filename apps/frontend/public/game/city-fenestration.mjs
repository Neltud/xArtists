// Original architectural relief, not transparent walk-through glass.
// Bay planes follow actual masonry faces; the glazing sits behind the raised
// casing. No new collision or ground-level doorway obstacles.
const TAU=Math.PI*2;
const classic=new Set(['residential','civic','monumental','gallery','arcade','rotunda']);
const horizontal=new Set(['editorial','industrial','workshop','observatory']);
const front=(x,z)=>({x,z,ux:1,uz:0,nx:0,nz:1});
const rear=(x,z)=>({x,z,ux:-1,uz:0,nx:0,nz:-1});
const flank=(x,z,s)=>({x,z,ux:0,uz:-s,nx:s,nz:0});
function bay(layout,y,w,h,lang,options={}){
 return {...layout,y,w,h,lang,arched:!!options.arched,stage:options.stage||'upper',face:options.face||'front',mullion:horizontal.has(lang)?'transom':'vertical'};
}
// Each support plane below corresponds to an actual source box or chamfer.
export function facadeBayPlan(b,lang){
 if(['museum','dao','venues','editions'].includes(b.id))return [];
 const academic=b.id==='academy',w=b.w,d=b.depth,h=b.height,seed=[...b.id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7),s=seed%2?1:-1;
 const round=['arena','globe','observatory','fountain','parliament'].includes(b.shape),twin=b.shape==='twin',tower=['spire','tower','network','exchange','command'].includes(b.shape),villa=['villa','atelier','factory','press','billboard'].includes(b.shape),top=h*(tower?.78:.72),out=[];
 const push=(p,y,W,H,opts)=>{if(W>=.32&&H>=.60)out.push(bay(p,y,W,H,lang,opts));};
 if(round){
  // True faceted elliptical drum: interpolate the exact 20-point chord,
  // not a curved offset that would float outside the polygon.
  for(let row=0;row<Math.max(1,Math.floor((top-.86)/2.22));row++){
   const y=row===0?.85:3.98+(row-1)*2.22,H=row===0?1.56:1.04;if(y+H>top-.04)continue;
   for(const j of row===0?[0,2,4,10,12,14,16,18]:[0,2,4,6,8,10,12,14,16,18]){
    const a=j*TAU/20,c=(j+1)*TAU/20,A=[w*.45*Math.cos(a),d*.45*Math.sin(a)],C=[w*.45*Math.cos(c),d*.45*Math.sin(c)],dx=C[0]-A[0],dz=C[1]-A[1],L=Math.hypot(dx,dz);
    // tangent reversed so normals point outward.
    push({x:(A[0]+C[0])/2,z:(A[1]+C[1])/2,ux:-dx/L,uz:-dz/L,nx:dz/L,nz:-dx/L},y,L*.68,H,{stage:row===0?'podium':'upper',face:'drum'});
   }
  }
  return out;
 }
 const podiumY=classic.has(lang)?.87:1.02,podiumH=classic.has(lang)?1.67:1.37;
 if(!twin){
  for(const a of [-1,1]){
   push(front(a*w*(academic?.19:.295),d*.46),podiumY,w*(academic?.106:.20),podiumH,{stage:'podium',face:'front',arched:classic.has(lang)&&w>=9});
   push(rear(a*w*.295,-d*.46),podiumY,w*.20,podiumH,{stage:'podium',face:'rear'});
   for(const z of [-d*.24,d*.24])push(flank(a*w*.46,z,a),.94,d*.19,1.58,{stage:'podium',face:'side'});
  }
 }else for(const a of [-1,1])push(front(a*w*.24,d*.45),.87,w*.17,1.63,{stage:'podium',face:'front'});
 const masses=twin?[{x:-w*.24,z:0,W:w*.43,D:d*.90,ceiling:top*.86,bevel:Math.min(w*.43,d*.90)*.13,side:-1},{x:w*.24,z:0,W:w*.43,D:d*.90,ceiling:top,bevel:Math.min(w*.43,d*.90)*.13,side:1}]:
 [tower?{x:-s*w*.11,z:-d*.04,W:w*.58,D:d*.80,ceiling:top,bevel:w*.072}:villa?{x:-s*w*.18,z:0,W:w*.55,D:d*.90,ceiling:top,bevel:w*.075}:{x:0,z:-d*.09,W:w*.72,D:d*.74,ceiling:top,bevel:w*.055}];
 // Academy has a double-height archive level. Keep two generous vertical
 // bands instead of adding extra residential-scale rows just because it is taller.
 const upperHeight=academic?2.16:1.04;
 for(const m of masses)for(let y=academic?7.62:4.03;y+upperHeight<m.ceiling;y+=academic?2.56:2.12){
  let fy=y,FH=upperHeight,span=m.W-2*m.bevel-.12,z=m.z+m.D/2,x=m.x;
  if(!twin&&!tower&&!villa){
   const cap=3.39+(top-3.39)*.44;
   // Forward projecting podium wing cannot support a bay that overhangs its roof.
   if(y<cap-.06){
    const avail=cap-y-.045;if(avail>=.65){FH=Math.min(FH,avail);span=w*.53;z=d*.45;}
    else fy=cap+.06;
   }
  }
  if(fy+FH<m.ceiling-.04){
   const n=lang==='archive'?3:span>5?5:3,step=span/n;
   for(let i=0;i<n;i++)push(front(x+(i-(n-1)/2)*step,z),fy,step*(lang==='archive'?.66:lang==='research'?.86:.77),FH,{face:'front'});
  }
  // Rear elevation now receives a real, anchored window on the core's back.
  // One broad bay per floor leaves masonry mass and stays in the old budget.
  push(rear(m.x,m.z-m.D/2),y,Math.min(span*.45,2.25),upperHeight,{face:'rear'});
  for(const a of [-1,1]){
   if(twin&&m.side!==a)continue;
   let edge=m.x+a*m.W/2,zz=m.z,width=Math.min(m.D-2*m.bevel-.12,d*.30),sy=y,sh=upperHeight;
   // At the wing's upper edge, fit the *whole* bay below its cap or
   // shift above it. Otherwise a frame anchored on the core is visually
   // buried behind the intersecting lower wing.
   const wing=!twin&&!tower&&!villa?{cap:3.39+(top-3.39)*.66,edge:a*w*.46,z:-d*.18,width:d*.26}:
     villa&&a===s?{cap:3.39+(top-3.39)*.70,edge:s*w*.44,z:-d*.22,width:d*.23}:
     tower&&a===s?{cap:3.39+(top-3.39)*.55,edge:s*w*.435,z:-d*.16,width:d*.27}:null;
   if(wing&&sy<wing.cap-.04){
    const avail=wing.cap-sy-.045;
    if(avail>=.65){edge=wing.edge;zz=wing.z;width=wing.width;sh=Math.min(sh,avail)}
    else sy=wing.cap+.06;
   }
   // The tower's full-height metal flank is the real visible outside
   // surface on this side (the former core glazing was behind it).
   if(tower&&a===-s){edge=a*w*.4075;zz=0;width=d*.27;}
   if(sy+sh<m.ceiling-.04)push(flank(edge,zz,a),sy,width,sh,{face:'side'});
  }
 }
 return out;
}
// 3D ring: outer returns from masonry to casing, casing front, inner returns
// down to the pane. No hidden overlapping solid frame boxes. Compact geometry.
// Render-only deterministic appearance. A single value is shared by every
// triangle of the pane, so the two triangles cannot disagree at a diagonal.
export function paneFinishFor(id,q){
 const key=[id,q.face,q.stage,q.x.toFixed(3),q.z.toFixed(3),q.y.toFixed(3),q.nx.toFixed(3),q.nz.toFixed(3)].join('|');
 let h=2166136261;for(let i=0;i<key.length;i++){h^=key.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}
 h^=h>>>16;h=Math.imul(h,0x7feb352d)>>>0;h^=h>>>15;h=Math.imul(h,0x846ca68b)>>>0;h^=h>>>16;
 const seed=(h>>>0)/4294967295;
 return Object.freeze({seed,roughness:.13+.12*seed});
}
export function appendFramedBay(g,q,id='facade'){
 const {w,h,y,lang}=q,th=Math.min(.085,w*.14,h*.11),depth=q.stage==='podium'?.115:.078,paneDepth=.016;
 const shape=(W,H,offset)=>q.arched?
  [[-W/2,offset],[W/2,offset],[W/2,offset+H*.75],[W*.26,offset+H*.94],[0,offset+H],[-W*.26,offset+H*.94],[-W/2,offset+H*.75]]:
  [[-W/2,offset],[W/2,offset],[W/2,offset+H],[-W/2,offset+H]];
 const outer=shape(w+2*th,h+2*th,-th),inner=shape(w,h,0);
 const P=(u,v,D)=>[q.x+q.ux*u+q.nx*D,y+v,q.z+q.uz*u+q.nz*D];
 const layer=(path,D)=>path.map(([u,v])=>P(u,v,D)),a=layer(outer,-.012),b=layer(outer,depth),c=layer(inner,depth),d=layer(inner,paneDepth);
 const casing=classic.has(lang)?1:2;
 for(let i=0;i<a.length;i++){const j=(i+1)%a.length;
  g.face(casing,[a[i],a[j],b[j],b[i]]);g.face(casing,[b[i],b[j],c[j],c[i]]);g.face(2,[c[i],c[j],d[j],d[i]]);
 }
 // The first fan vertex is shared by all triangles in this pane.
 // Leave the actual exported geometry and glTF palette untouched.
 const part=g.parts[3],first=part.p.length/3;
 g.face(3,d,[q.nx,0,q.nz]);
 (part.paneFinishes??=new Map()).set(first,paneFinishFor(id,q));
 const band=(u0,v0,u1,v1)=>{const a=P(u0,v0,paneDepth+.004),b=P(u1,v0,paneDepth+.004),c=P(u1,v1,paneDepth+.004),d=P(u0,v1,paneDepth+.004),e=P(u0,v0,paneDepth+.036),f=P(u1,v0,paneDepth+.036),j=P(u1,v1,paneDepth+.036),k=P(u0,v1,paneDepth+.036);g.face(2,[e,f,j,k]);g.face(2,[a,e,k,d]);g.face(2,[f,b,c,j]);};
 const mullion=q.stage==='podium'||q.face==='front'||(q.face==='drum'&&q.nx>0);
 if(mullion&&q.mullion==='transom')band(-w/2,h*.54,w/2,h*.54+.043);
 else if(mullion)band(-.024,.012,.024,q.arched?h*.93:h-.012);
 // Real sill lip, with underside return (two triangles each).
 if(q.stage==='podium'&&q.face!=='rear'){
  const l=-w/2-th-.035,r=w/2+th+.035,z=depth+.023,Y=-th-.037;
  g.face(1,[P(l,Y,0),P(r,Y,0),P(r,Y,z),P(l,Y,z)]);
  g.face(1,[P(l,Y,z),P(r,Y,z),P(r,Y+.043,z),P(l,Y+.043,z)]);
 }
}
export function appendFacadeWindows(g,b,lang){const plan=facadeBayPlan(b,lang);for(const q of plan)appendFramedBay(g,q,b.id);return plan.length;}
