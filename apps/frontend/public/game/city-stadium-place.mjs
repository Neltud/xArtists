import {stadiumGates,gateMesh,gateLabel} from './city-stadium-gates.mjs';
// Metropolitan stadium forecourt. Flat decorative geometry aligned with the
// existing powered entrance; no new solid obstacles in the navigation mesh.
import {materialColor} from './city-luxury.mjs';
import {monumentSignPixels} from './city-retail.mjs';
import {entrancePlane} from './city-entrance-layout.mjs';
export const stadiumArtPanel=b=>({x:b.x+20.8,y:1.55,z:b.z+b.depth/2-.055,w:3.2,h:2.05});
const M=materialColor;
export function addStadiumPlace(m,b){
 if(b?.id!=='venues')return;
 const x=b.x,z=b.z+b.depth/2,door=entrancePlane(b),stone=M([.80,.76,.66],'limestone'),cream=M([.90,.84,.69],'limestone'),silver=M([.51,.59,.63],'metal'),bronze=M([.59,.43,.25],'metal'),indigo=M([.15,.22,.38],'metal'),light=M([.94,.83,.57],'light'),ink=M([.21,.13,.07],'metal'),grass=M([.25,.42,.29],'stone');
 // A 128-metre landmark deserves a real urban plaza. The approach is
 // approximately 24m deep, with a 14m ceremonial central promenade.
 m.box(x,.042,z+10.5,b.w-1,.042,21.0,stone);
 m.box(x,.085,z+10.5,14,.019,21,cream);
 m.box(x,.040,z+24.4,14,.025,7.0,stone);
 for(const side of [-1,1]){
  m.box(x+side*6.86,.107,z+10.5,.16,.011,21,bronze);
  m.box(x+side*7.26,.089,z+10.5,.13,.009,21,silver);
  for(let i=0;i<9;i++){
   const off=9.8+i*5.65;
   m.box(x+side*off,.088,z+10.5,.055,.007,20.5,silver);
  }
  for(const p of [1,3.8,6.6,9.4,12.2,15,17.8,20.5])m.box(x+side*6.86,.119,z+p,.28,.014,.28,light);
  // Flush garden mosaics at the flanks, not obstacles or private plots.
  m.box(x+side*47.1,.089,z+16.8,21,.012,6.6,grass);
  m.box(x+side*47.1,.104,z+16.8,20.8,.008,.09,bronze);
  m.box(x+side*47.1,.104,z+16.8,.09,.008,6.4,bronze);
 }
 // Nested celestial arc inlays in the open paved square.
 const arc=(r,mat,y)=>{for(let i=0;i<18;i++){
  const a=Math.PI*i/18,b=Math.PI*(i+1)/18,P=(t,R)=>[x+R*Math.cos(t),y,z+R*.36*Math.sin(t)];
  m.quad(P(a,r),P(b,r),P(b,r-.095),P(a,r-.095),mat);
 }};
 for(const r of [17,29,41,53])arc(r,bronze,.10);
 // Human-scaled automatic doors remain the actual entrance; a cantilevered
 // silver foyer canopy visually attaches them to the monumental south gate.
 m.box(x,4.05,(z+door)/2,11.8,.30,door-z+.52,cream);
 m.box(x,4.34,(z+door)/2,12.2,.11,door-z+.57,bronze);
 for(const side of [-1,1]){
  m.box(x+side*5.56,3.99,(z+door)/2,.12,.055,door-z+.42,light);
  // Huge pennants mounted on real piers, high enough to be legible.
  m.box(x+side*20.8,6.0,z-.015,2.1,7.3,.045,indigo);
  m.box(x+side*20.8,6.0,z+.013,.17,7.3,.018,bronze);
  m.box(x+side*20.8,13.20,z+.010,2.3,.11,.028,bronze);
  for(const y of [8.02,9.0,10.0])m.box(x+side*20.8,y,z+.018,1.22,.070,.017,light);
 }
 // Solid-run bronze lettering mounted on the actual 46m architrave.
 const glyph=monumentSignPixels('STADE DES TROIS LUNES'),unit=.28,ux=Math.min(.47,42/glyph.width),pz=z-.045;
 for(let row=0;row<7;row++){
  const cols=glyph.pixels.filter(p=>p[1]===row).map(p=>p[0]).sort((a,b)=>a-b);
  for(let i=0;i<cols.length;){
   const start=cols[i];let end=start;while(i+1<cols.length&&cols[i+1]===end+1){end=cols[++i]}
   i++;const X0=x+(start-(glyph.width-1)/2)*ux-ux*.48,X1=x+(end-(glyph.width-1)/2)*ux+ux*.48,Y=19.02+(6-row)*unit;
   m.quad([X0,Y-unit*.48,pz],[X1,Y-unit*.48,pz],[X1,Y+unit*.48,pz],[X0,Y+unit*.48,pz],ink);
  }
 }
 // Small art tablet anchored to a real stone pier.
 const panel=stadiumArtPanel(b);
 m.box(panel.x,panel.y-.07,panel.z-.022,panel.w+.15,panel.h+.14,.08,bronze);
 m.box(panel.x,panel.y,panel.z+.021,panel.w,panel.h,.035,cream);
}
// Soft scenic framing at the distant plaza; still the player's real camera.
// Manual look, driving, flight and rooms bypass it. Near the actual entrance
// the ordinary third-person camera remains in control.
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export function stadiumFraming(b,p,yaw,aspect){
 if(!b||!p||![p.x,p.z,yaw,aspect].every(Number.isFinite)||aspect<=0)return null;
 const forward=p.z-b.door.z,lateral=Math.abs(p.x-b.x);
 const strength=smooth(5,18,forward)*(1-smooth(33,43,forward))*(1-smooth(12,40,lateral))*smooth(.55,.93,Math.cos(yaw));
 if(strength<.001)return null;
 return {rise:9.6*strength,depth:10.0*strength,fov:Math.PI/3+strength*(aspect<1.10?.86:.64)};
}

// Local spectators are independent fictional visitors, never new Genesis
// ownership records. Only the stadium quarter samples them; the rest of the
// city retains its existing resident and GPU budget.
const fanColors=[[.68,.74,.87],[.45,.29,.88],[.86,.72,.44],[.10,.58,.82]];
export function stadiumFans(b,time,blocked=()=>false){
 if(b?.id!=='venues')return [];
 const t=Number.isFinite(time)?time:0,result=[],front=b.z+b.depth/2;
 for(let i=0;i<12;i++){
  const side=i%2?1:-1,row=Math.floor(i/2),phase=i*2.7,a=t*.15+phase;
  const x=b.x+side*(11+row*4.4)+Math.sin(a)*1.8,z=front+7+(row%3)*3.5+Math.cos(a)*2.1;
  if(blocked(x,z,.65))continue;
  const vx=Math.cos(a)*.27,vz=-Math.sin(a)*.315;
  result.push({id:'stadium-fan-'+i,stadiumFan:true,name:'Supporter '+(i+1),x,z,color:fanColors[i%4],skin:[[.73,.51,.36],[.48,.29,.21],[.88,.69,.56]][i%3],style:'visitor',phase,moving:true,speed:Math.hypot(vx,vz),facing:Math.atan2(vx,vz),gesture:'none',activity:'Arrive au stade'});
 }return result;
}
export function stadiumFanDialogue(p){return p?.stadiumFan?{role:'Supporter · Arène des Trois Lunes',text:'Viens assister à un match ou rejoindre une équipe. Quatre portes, nord, sud, est et ouest, mènent au grand foyer.',destination:'venues'}:null}

// Four readable gates, attached stone awnings and walkable perimeter apron.
// Use a transformed local frame for every cardinal entry. No extra solid
// elements on the footpath outside the standard entrance pockets.
export function addStadiumGatePlaces(m,b){
 if(b?.id!=='venues')return;
 const stone=M([.80,.76,.66],'limestone'),bronze=M([.59,.43,.25],'metal'),lamp=M([.94,.83,.57],'light'),ink=M([.12,.15,.23],'metal');
 for(const g of stadiumGates(b)){
  const a=gateMesh(m,g),x=g.gate?0:b.x,z=g.gate?0:b.z+b.depth/2;
  if(g.gate){
   a.box(x,.042,z+4.4,11.8,.042,8.8,stone);
   a.box(x,3.8,z+.87,8.6,.24,1.8,stone);
   a.box(x,4.04,z+.87,8.8,.095,1.83,bronze);
   a.box(x,3.76,z+1.65,7.4,.045,.12,lamp);
  }
  // Wayfinding panel is mounted to the existing lintel, never floating.
  const y=g.gate?3.18:3.20;
  a.box(x,y,z+1.82,3.15,.42,.12,ink);
  const glyph=monumentSignPixels('PORTE '+gateLabel(g).toUpperCase()),u=Math.min(.050,2.88/glyph.width);
  for(let row=0;row<7;row++){
   const cols=glyph.pixels.filter(p=>p[1]===row).map(p=>p[0]).sort((a,b)=>a-b);
   for(let i=0;i<cols.length;){const start=cols[i];let end=start;while(i+1<cols.length&&cols[i+1]===end+1)end=cols[++i];i++;
    const x0=x+(start-(glyph.width-1)/2)*u-u*.48,x1=x+(end-(glyph.width-1)/2)*u+u*.48,Y=y+.21+(3-row)*u,Z=z+1.885;
    a.quad([x0,Y-u*.48,Z],[x1,Y-u*.48,Z],[x1,Y+u*.48,Z],[x0,Y+u*.48,Z],lamp);
   }
  }
  for(const s of [-1,1])a.box(x+s*1.1,.10,z+4.15,.055,.014,4.1,lamp);
 }
 // Flush walkable apron around the full perimeter; connect to southern plaza.
 const W=b.w/2,D=b.depth/2;
 for(const s of [-1,1]){
  m.box(b.x+s*(W+4.25),.012,b.z,8.5,.027,b.depth+17,stone);
  if(s<0)m.box(b.x,.012,b.z-D-4.25,b.w,.027,8.5,stone);
 }
}
