// R-01 is original nonoperational museum scenery. Scene coordinates are
// artistic proportions ONLY, not construction scale, dimensions or geometry
// of any proposed real apparatus. No working actuator, powertrain or wiring.
import {materialColor} from './city-luxury.mjs';
export const EAGLE_MAQUETTE='lab-eagle-maquette',EAGLE_MAQUETTE_STATION='lab:upper:1';
export const eagleMaquetteParts=Object.freeze([
 Object.freeze({name:'Harnais de représentation',family:'Textile et polymères · aspect visuel',concept:'Le poids est la force due à la gravité. Cette silhouette ne mesure ni charge ni résistance.'}),
 Object.freeze({name:'Articulations symboliques',family:'Métal · aspect visuel',concept:'Une articulation évoque un mouvement relatif, mais ne décrit aucun mécanisme, contrôle ou transmission.'}),
 Object.freeze({name:'Surfaces d’aigle',family:'Fibres et plumes · aspect visuel',concept:'La portance et la traînée décrivent des forces de l’air. Ces surfaces artistiques ne prédisent aucune force ni aptitude au vol.'}),
 Object.freeze({name:'Geste du joueur',family:'Interface · pictogramme',concept:'Un geste humain peut être représenté par une entrée dans une simulation. Ici, aucun capteur, système de commande ou geste de vol réel.'}),
 Object.freeze({name:'Énergie',family:'Module conceptuel · décor',concept:'Toute transformation d’énergie implique des pertes. La capsule n’est ni batterie, ni moteur, ni source d’énergie opérationnelle.'}),
 Object.freeze({name:'Affichage virtuel',family:'Verre et lumière · aspect visuel',concept:'Une interface peut aider à distinguer concepts et résultats. Ici, aucun instrument, mesure, télémétrie ni performance réelle.'})
]);
export const eagleMaquetteState=()=>({turn:0,expanded:false,part:0});
function valid(s){return {turn:Number.isInteger(s?.turn)&&s.turn>=0&&s.turn<8?s.turn:0,expanded:s?.expanded===true,part:Number.isInteger(s?.part)&&s.part>=0&&s.part<eagleMaquetteParts.length?s.part:0}}
export function moveEagleMaquette(s,action){const v=valid(s);if(action==='turn')return {...v,turn:(v.turn+1)%8};if(action==='explode')return {...v,expanded:!v.expanded};if(action==='part')return {...v,part:(v.part+1)%eagleMaquetteParts.length};return v;}
export function eagleMaquetteReading(s){const v=valid(s);return {...eagleMaquetteParts[v.part],angle:v.turn*45,view:v.expanded?'Vue éclatée':'Vue assemblée',expanded:v.expanded};}
export function eagleMaquetteRoom(room){
 if(room?.id!=='lab'||room.zone!=='upper'||room.objects?.[1]?.kind!=='scanner')return room;
 const objects=room.objects.slice();objects[1]={...objects[1],kind:EAGLE_MAQUETTE,h:2.55};
 return {...room,objects,stationLabels:[room.stationLabels?.[0],'R-01 · Maquette Aigle',room.stationLabels?.[2]],eagleMaquette:true};
}
const TAU=Math.PI*2,add=(a,b)=>a.map((v,k)=>v+b[k]),sub=(a,b)=>a.map((v,k)=>v-b[k]),scale=(a,s)=>a.map(v=>v*s),unit=a=>scale(a,1/(Math.hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function appendEagleMaquette(m,o,state=eagleMaquetteState()){
 if(o?.kind!==EAGLE_MAQUETTE)return false;
 const s=valid(state),angle=s.turn*TAU/8,ex=s.expanded?1:0,rot=p=>[p[0]*Math.cos(angle)-p[2]*Math.sin(angle),p[1],p[0]*Math.sin(angle)+p[2]*Math.cos(angle)];
 const origin=[o.x,0,o.z],world=(p,turned=true)=>add(origin,turned?rot(p):p),start=m.p.length;
 const ink=(rgb,material,group=-1)=>materialColor(rgb.map(v=>group===s.part?Math.min(1,v*1.14+.025):v),material);
 const graphite=ink([.095,.13,.18],'metal'),walnut=ink([.28,.19,.12],'wood'),gold=ink([.66,.47,.23],'metal'),glass=ink([.18,.44,.49],'glass'),ivory=ink([.83,.80,.71],'marble');
 const tri=(a,b,c,color,turned=true)=>m.tri(world(a,turned),world(b,turned),world(c,turned),color),quad=(a,b,c,d,color,turned=true)=>{tri(a,b,c,color,turned);tri(a,c,d,color,turned)};
 function block(center,size,color,turned=true){
  const [x,y,z]=center,[a,b,c]=size.map(v=>v/2),p=[[-a,-b,-c],[a,-b,-c],[a,b,-c],[-a,b,-c],[-a,-b,c],[a,-b,c],[a,b,c],[-a,b,c]].map(q=>add([x,y,z],q));
  for(const [i,j,k,l] of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])quad(p[i],p[j],p[k],p[l],color,turned)
 }
 function surface(grid,color,turned=true){
  const initial=m.p.length,n=[],emit=(a,b,c)=>{tri(a[0],b[0],c[0],color,turned);for(const q of [a,b,c])n.push(...(turned?rot(q[1]):q[1]))};
  for(let j=0;j<grid.length-1;j++)for(let i=0;i<grid[j].length;i++){const k=(i+1)%grid[j].length,a=grid[j][i],b=grid[j][k],c=grid[j+1][k],d=grid[j+1][i];emit(a,b,c);emit(a,c,d);}
  (m.normalOverrides??=[]).push({start:initial,normals:Float32Array.from(n)})
 }
 function ellipsoid(center,radii,color,segments=16,rows=12,turned=true){
  const grid=Array.from({length:rows+1},(_,j)=>Array.from({length:segments},(_,i)=>{
   const a=i/segments*TAU,t=Math.PI*j/rows,normal=[Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)];
   return [add(center,normal.map((v,k)=>v*radii[k])),unit(normal.map((v,k)=>v/radii[k]))];
  }));surface(grid,color,turned)
 }
 function bead(path,r,color,segments=10){
  const grid=path.map((p,j)=>{const axis=unit(sub(path[Math.min(j+1,path.length-1)],path[Math.max(0,j-1)])),normal=unit(cross(axis,Math.abs(axis[2])<.9?[0,0,1]:[0,1,0])),side=unit(cross(axis,normal));
   return Array.from({length:segments},(_,i)=>{const a=i/segments*TAU,n=add(scale(normal,Math.cos(a)),scale(side,Math.sin(a)));return [add(p,scale(n,r)),n]})});
  surface(grid,color);for(const j of [0,path.length-1])for(let i=0;i<segments;i++)tri(path[j],grid[j][i][0],grid[j][(i+1)%segments][0],color);
 }
 // Closed three-dimensional curved feather volumes; their shapes are
 // decorative sculpture only, with no aerodynamic profile specification.
 function feather(a,b,bend,width,color){
  const rows=10,n=8,axis=unit(sub(b,a)),side=unit([-axis[1],axis[0],0]),grid=Array.from({length:rows+1},(_,j)=>{
   const t=j/rows,center=add(add(scale(a,1-t),scale(b,t)),scale(side,bend*Math.sin(t*Math.PI))),w=width*(.03+.97*Math.pow(Math.sin(Math.PI*t),.75)),depth=.015*Math.sin(Math.PI*t)+.002;
   return Array.from({length:n},(_,i)=>{const q=i/n*TAU,normal=unit(add(scale(side,Math.cos(q)),[0,0,Math.sin(q)]));return [add(center,add(scale(side,w*Math.cos(q)),[0,0,depth*Math.sin(q)])),normal]});
  });surface(grid,color);for(const j of [0,rows])for(let i=0;i<n;i++)tri(grid[j][0][0],grid[j][i][0],grid[j][(i+1)%n][0],color)
 }
 // Gallery mounting, wholly independent of the model. Display remains
 // aligned with the actual station; only the sculpture rotates in inspection.
 block([0,.045,0],[2.12,.09,1.67],graphite,false);block([0,.17,0],[1.98,.16,1.54],walnut,false);block([0,.275,0],[2.08,.055,1.64],gold,false);block([0,.32,0],[1.95,.055,1.51],graphite,false);
 block([0,.42,0],[.45,.16,.51],gold,false);block([0,.55,0],[.36,.18,.41],graphite,false);
 // A neutral gallery support, not a component of the displayed concept.
 block([0,.70,.075],[.07,.15,.07],graphite,false);
 // Torso display form and curved textile surfaces. These are deliberately
 // disconnected sculptural symbols, not an engineering assembly.
 const torsoZ=.10+ex*.15,harness=ink([.15,.22,.29],'stone',0),trim=ink([.50,.64,.65],'fabric',0),bronze=ink([.76,.51,.23],'metal',0);
 ellipsoid([0,1.30,torsoZ],[.27,.53,.18],harness,22,14);
 ellipsoid([0,1.75,torsoZ],[.12,.11,.11],harness,16,10);
 for(const side of [-1,1]){
  const X=x=>side*x;
  bead([[X(.06),1.69,torsoZ+.06],[X(.20),1.61,torsoZ+.14],[X(.17),1.37,torsoZ+.18],[X(.11),1.12,torsoZ+.16],[X(.09),.98,torsoZ+.08]],.038,trim,12);
  bead([[X(.08),1.71,torsoZ-.04],[X(.22),1.58,torsoZ-.12],[X(.18),1.31,torsoZ-.18],[X(.11),1.07,torsoZ-.11]],.03,trim,10);
  ellipsoid([X(.17),1.28,torsoZ+.16],[.056,.07,.032],bronze,12,8);
 }
 bead([[-.21,1.16,torsoZ+.10],[0,1.12,torsoZ+.193],[.21,1.16,torsoZ+.10]],.027,bronze);
 // Two abstract wing fans and isolated articulation medallions. The fans
 // split away in exploded view, with a deliberate empty space rather than
 // any real working linkage or instructions.
 for(const side of [-1,1]){
  const X=x=>side*x,z=-.17-ex*.095,x0=ex*.085,root=[X(.27+x0),1.53,z],wing=ink([.65,.43,.20],'metal',1),joint=ink([.33,.46,.54],'metal',1);
  ellipsoid([X(.30+ex*.045),1.56+ex*.10,-.04-ex*.12],[.10,.10,.045],wing,18,12);
  ellipsoid([X(.30+ex*.045),1.56+ex*.10,.012-ex*.12],[.046,.046,.023],joint,14,10);
  // Broad sculptural wing leading curve and layered feather palette.
  bead([root,[X(.40+x0),1.78,z],[X(.59+x0),1.95,z-.01],[X(.72+x0),2.02,z-.025]],.028,wing,12);
  const feathers=[[[.42,1.76],[.72,2.24],.065],[[.47,1.78],[.82,2.09],.063],[[.50,1.77],[.855,1.91],.061],[[.49,1.69],[.85,1.75],.060],[[.44,1.65],[.80,1.58],.061],[[.40,1.59],[.72,1.39],.057],[[.35,1.53],[.58,1.23],.052],[[.31,1.49],[.43,1.15],.048]];
  feathers.forEach(([a,b,w],i)=>{
   const q=ink(i%3===0?[.68,.48,.27]:i%3===1?[.88,.84,.72]:[.67,.66,.59],'stone',2);
   feather([X(a[0]+x0),a[1],z+.02-i*.005],[X(b[0]+x0),b[1],z-.05],side*.038,w,q);
  });
  // Small layered feathers, read as individually sculpted pieces.
  for(let i=0;i<4;i++)feather([X(.31+x0+.036*i),1.59+.026*i,z+.04],[X(.43+x0+.052*i),1.43+.036*i,z+.065],side*.015,.028,ink([.59,.49,.33],'metal',2));
 }
 // Separated conceptual capsule, gesture glyph and display. No wiring,
 // device internals, selection, motor, control settings or parameters.
 const energy=ink([.19,.47,.52],'glass',4),energyP=[0,.88-ex*.075,-.12-ex*.33];
 ellipsoid(energyP,[.135,.19,.092],energy,22,12);ellipsoid(add(energyP,[0,.12,.075]),[.074,.042,.022],gold,14,10);
 const gesture=ink([.80,.65,.38],'metal',3),gx=-.42-ex*.17,gz=.22+ex*.18;
 ellipsoid([gx,.79,gz],[.080,.088,.035],gesture,16,10);
 for(let i=0;i<4;i++)bead([[gx-.061+i*.040,.84,gz],[gx-.061+i*.040,1.00-(Math.abs(i-1.5)*.043),gz+.013]],.015,gesture,8);
 bead([[gx-.05,.78,gz],[gx-.12,.87,gz+.012]],.019,gesture,8);
 const dx=.43+ex*.15,dz=.23+ex*.20,display=ink([.12,.43,.46],'glass',5);
 block([dx,.74,dz],[.29,.22,.07],graphite);block([dx,.74,dz+.043],[.242,.17,.018],display);
 for(let i=0;i<3;i++)block([dx-.070+i*.070,.70+i*.025,dz+.056],[.034,.038,.007],ink([.62,.87,.80],'light',5));
 return m.p.length>start;
}
