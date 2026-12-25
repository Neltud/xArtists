import {addMarketplaceHallArchitecture,addMarketplaceHallEnclosure} from './city-marketplace-hall.mjs';
import {addHeritageWallBay,heritageProfile} from './city-heritage.mjs';
// Authored architectural direction for each module. Plan shape is genuine
// geometry (floor, wall and collision), not a colour variation.
// Three rooms evolve the language: hall, wing, archive/upper.
const directions=Object.freeze({
 'world-rights':['Archivium','facets','stone'],app:['Portique des services','splayed','metal'],
 daily:['Agora éditoriale','apse','plaster'],auction:['Hémicycle des enchères','rotunda','wood'],
 rwa:['Chambre forte des œuvres','chamfer','stone'],market:['Halle des créateurs','splayed','metal'],
 tours:['Belvédère des voyages','rotunda','glass'],analytics:['Observatoire orbital','ellipse','glass'],
 editions:['Manufacture du papier','asymmetric','wood'],venues:['Grand foyer des tribunes','apse','glass'],
 studio:['Atelier verrière','asymmetric','glass'],'gallery-builder':['Galerie polygonale','facets','plaster'],
 'nft-factory':['Fabrique cristalline','chamfer','metal'],ads:['Forum des images','ellipse','metal'],
 lia:['Sanctuaire des données','ellipse','glass'],agents:['Nef des agents','facets','metal'],
 command:['Amphithéâtre de veille','apse','metal'],lightning:['Chambre des éclairs','asymmetric','metal'],
 lab:['Laboratoire lenticulaire','rotunda','glass'],simulation:['Chambre des scénarios','ellipse','plaster'],
 entities:['Constellation des réseaux','facets','glass'],trading:['Halle des marchés','apse','wood'],
 tro:['Nef du protocole','chamfer','stone'],'tro-crosschain':['Portail des horizons','splayed','glass'],
 staking:['Salle des validateurs','facets','stone'],liquidity:['Nymphée des réserves','rotunda','stone'],
 hatom:['Galerie des garanties','chamfer','wood'],burnify:['Forge des preuves','asymmetric','metal'],
 sale:['Halle des offres','splayed','wood'],tip:['Salon des mécènes','apse','plaster'],
 wallet:['Maison des clés','chamfer','stone'],portfolio:['Cabinet des curiosités','ellipse','wood'],
 packs:['Salon des compagnons','asymmetric','wood'],account:['Atrium municipal','splayed','stone'],
 identity:['Cabinet des attestations','chamfer','plaster'],payments:['Chambre des reçus','facets','stone'],
 history:['Scriptorium des traces','asymmetric','wood'],status:['Phare des signaux','ellipse','glass'],
 legal:['Hémicycle de justice','apse','stone'],guide:['Loggia des voyageurs','rotunda','plaster'],
 'civic-hall':['Forum des habitants','apse','wood'],'collective-gallery':['Galerie des marées','ellipse','plaster'],
 'makers-house':['Nef des inventeurs','splayed','wood']
});
const families=['facets','splayed','apse','rotunda','chamfer','ellipse','asymmetric'];
const hash=s=>[...s].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
// Positive orientation in x-z. Front stays wide to preserve both entries
// and legacy portal/terminal coordinates. Rear is reshaped in plan.
// Each curved wall uses a convex circular/elliptical polygon.
export function roomForm(room){
 if(room.retail||room.architecture||!directions[room.id])return null;
 const [name,preferred,material]=directions[room.id],zone=room.zone||'hall',seed=hash(room.id+':'+zone);
 const index=zone==='hall'?0:zone==='wing'?1:2;
 const family=families[(families.indexOf(preferred)+index*(1+seed%3))%families.length];
 const x=room.width/2,z=room.depth/2,span=1.5+(seed%1701)*.00085;
 // Curve depth remains smaller than the rear furniture clearance.
 const cut=Math.min(z-4.1,span),left=family==='asymmetric'?x*(.28+(seed%13)*.009):x*(.16+(seed%9)*.012),
 right=family==='asymmetric'?x*(.09+((seed>>>12)%13)*.009):x*(.16+((seed>>>8)%9)*.012);
 let rear;
 if(['apse','rotunda','ellipse'].includes(family)){
  const steps=family==='apse'?6:family==='rotunda'?12:18;
  rear=Array.from({length:steps+1},(_,i)=>{
   const a=Math.PI-i*Math.PI/steps;
   return [x*Math.cos(a),-z+cut-cut*Math.sin(a)];
  });
 }else if(family==='splayed'){
  rear=[[-x,-z+cut],[-x+left,-z],[x-right,-z],[x,-z+cut*.8]];
 }else if(family==='facets'){
  rear=[[-x,-z+cut],[-x+left*.45,-z+cut*.38],[-x+left,-z],[x-right,-z],[x-right*.45,-z+cut*.38],[x,-z+cut]];
 }else{
  rear=[[-x,-z+cut],[-x+left,-z],[x-right,-z],[x,-z+cut]];
 }
 const frontCut=index?Math.min(2.4,1.1+(seed%19)*.061):0;
 const front=frontCut>0?[[x,z-frontCut],[x-right*.85,z],[-x+left*.85,z],[-x,z-frontCut]]:[[x,z],[-x,z]];
 const points=[...rear,...front];
 return {name:index===0?name:room.title,family,material,seed,points,rearEdges:rear.length-1,frontEdges:front.length-1};
}
export function formContains(form,x,z,r=0){
 if(!form)return true;
 return form.points.every((a,i)=>{
  const b=form.points[(i+1)%form.points.length],dx=b[0]-a[0],dz=b[1]-a[1];
  return dx*(z-a[1])-dz*(x-a[0])>=r*Math.hypot(dx,dz)-1e-8;
 });
}
export function formActive(room){return !room.retail&&room.form}
// Same polygon drives visuals, map and collision. No objects in walking area.
// Structural rear wall bays have stepped caps, inlaid lower courses, glazing
// or timber ribs depending on the authored language. Open front/low sides
// preserve the elevated camera; no roof obscures navigation.
export function addRoomForm(m,room,wall,floor,trim,light,materialColor){
 if(addMarketplaceHallArchitecture(m,room))return;
 const f=room.form,p=f.points,seed=f.seed,H=room.height;
 const heritage=heritageProfile(room.id);wall=materialColor(wall.map((v,i)=>v*.52+heritage.stone[i]*.48),'limestone');
 const face=materialColor(f.material==='glass'?[.22,.36,.41]:f.material==='wood'?[.40,.27,.20]:f.material==='metal'?[.30,.33,.41]:[.67,.62,.56],f.material);
 const point=(v,y)=>[v[0],y,v[1]];
 const band=(a,b,y0,y1,color,offset=0)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),nx=-dz/l*offset,nz=dx/l*offset;
  const A=[a[0]+nx,a[1]+nz],B=[b[0]+nx,b[1]+nz];
  m.quad(point(A,y0),point(B,y0),point(B,y1),point(A,y1),color);
 };
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length];
  m.tri([0,0,0],point(a,0),point(b,0),floor);
  band(a,b,-.15,0,trim);
  if(i>f.rearEdges&&i<p.length-1)continue;// front threshold remains open
  const rear=i<f.rearEdges,sideHeight=rear?H:.55;
  band(a,b,0,sideHeight,wall);
  band(a,b,.055,.22,trim,.035);
  if(rear){
   const rise=H-.28-(seed%5)*.045;
   band(a,b,.36,Math.min(1.15,H*.28),face,.06);
   band(a,b,rise,H-.09,trim,.055);
   band(a,b,rise-.09,rise-.035,light,.07);
   const length=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.floor(length/(1.3+(seed%3)*.33)));
   for(let j=0;j<n;j++){
    const t=j/n,u=Math.min(1,t+Math.min(.10,.15/length)),v=t+(1/n)*.18,w=t+(1/n)*.82;
    const at=q=>[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q];
    band(at(t),at(u),.23,rise,trim,.11);
    band(at(v),at(w),1.25,rise-.35,face,.06);
    band(at(v),at(w),rise-.35,rise-.29,light,.10);
   }
   addHeritageWallBay(m,room,a,b,materialColor);
  }else {
   band(a,b,.48,.56,trim,.035);
   // Rear portions of the side walls rise into actual room returns.
   // Front stays open for the orbit camera and both portal pads.
   const back=a[1]<b[1]?a:b,front=back===a?b:a;
   const at=t=>[back[0]+(front[0]-back[0])*t,back[1]+(front[1]-back[1])*t];
   const q=at(.43+(seed%7)*.035), top=H*(.78+(seed%4)*.045);
   const A=back===a?back:q,B=back===a?q:back;
   band(A,B,.54,top,wall);
   band(A,B,.70,1.14,face,.04);
   band(A,B,top-.19,top-.055,trim,.06);
   band(A,B,top-.28,top-.23,light,.07);
   const N=3+(seed%3);for(let j=0;j<N;j++){
    const t=j/N*.43, t2=t+.035;
    const P=at(t),Q=at(t2);
    band(back===a?P:Q,back===a?Q:P,.54,top,trim,.09);
   }
  }
 }
 // Inlaid procession axes and medallion lie flush, not physical obstacles.
 const r=Math.min(room.width*.22,room.depth*.18),rings=f.family==='rotunda'?3:f.family==='ellipse'?2:1,segments=f.family==='facets'?6:f.family==='chamfer'?8:28;
 for(let k=0;k<rings;k++){
  const R=r*(1-k*.19),w=.045+(seed%3)*.018;
  for(let i=0;i<segments;i++){
   const a=2*Math.PI*i/segments,b=2*Math.PI*(i+1)/segments,at=(t,d)=>[Math.cos(t)*d,.006+k*.001,room.depth*.19+Math.sin(t)*d*.72];
   m.quad(at(a,R),at(b,R),at(b,R-w),at(a,R-w),k===0?trim:light);
  }
 }
}

// Complement the old cutaway only when the camera is inside the room.
// Side-wall portions already drawn in addRoomForm remain untouched. Door
// apertures use the real local portal x positions, leaving the full threshold.
export function addRoomEnclosure(m,room,wall,trim,materialColor){
 const marketCount=addMarketplaceHallEnclosure(m,room);if(marketCount)return marketCount;
 const f=room.form;if(!f||room.retail||room.architecture)return 0;
 const p=f.points,seed=f.seed,H=room.height,heritage=heritageProfile(room.id);
 wall=materialColor(wall.map((v,i)=>v*.52+heritage.stone[i]*.48),'limestone');
 const doors=[...(room.portals||[]).map(q=>({x:q.x,half:1.39})),...(room.exit?[{x:room.exit.x,half:1.35}]:[])];
 const at=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];let count=0;
 const band=(a,b,y0,y1,c,offset=0)=>{
  if(y1-y0<.005||Math.hypot(b[0]-a[0],b[1]-a[1])<.005)return;
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),nx=-dz/l*offset,nz=dx/l*offset,point=(v,y)=>[v[0]+nx,y,v[1]+nz];
  m.quad(point(a,y0),point(b,y0),point(b,y1),point(a,y1),c);count++;
 };
 for(let i=f.rearEdges;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],front=i>f.rearEdges&&i<p.length-1;
  if(!front){
   const back=a[1]<b[1]?a:b,forward=back===a?b:a,q=at(back,forward,.43+(seed%7)*.035),top=H*(.78+(seed%4)*.045);
   const A=back===a?back:q,B=back===a?q:back,C=back===a?q:forward,D=back===a?forward:q;
   band(A,B,top,H,wall);band(C,D,.55,H,wall);
   band(a,b,H-.22,H-.155,trim,.04);
   continue;
  }
  // Existing inner-door frames live near the forward plane. Split every
  // front edge at the aperture x boundaries and do not fill its clear span.
  const cuts=[0,1],dx=b[0]-a[0];
  if(Math.abs(dx)>.0001)for(const d of doors)for(const x of [d.x-d.half,d.x+d.half]){const t=(x-a[0])/dx;if(t>0&&t<1)cuts.push(t)}
  cuts.sort((x,y)=>x-y);
  for(let j=1;j<cuts.length;j++){
   const A=at(a,b,cuts[j-1]),B=at(a,b,cuts[j]),middle=at(a,b,(cuts[j-1]+cuts[j])*.5);
   const opening=doors.some(d=>Math.abs(middle[0]-d.x)<d.half);
   band(A,B,opening?Math.min(H,3.39):0,H,wall);
   band(A,B,H-.22,H-.155,trim,.04);
  }
 }
 return count;
}
