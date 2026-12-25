import {materialColor} from './city-luxury.mjs';
import {addTuduriRelief} from './city-silver-moon.mjs';
const M=materialColor,stone=M([.82,.72,.56],'limestone'),trim=M([.65,.48,.27],'metal'),oak=M([.32,.22,.14],'wood'),silver=M([.68,.73,.77],'metal'),dark=M([.15,.22,.28],'stone'),glass=M([.30,.53,.58],'glass'),lamp=M([.95,.87,.66],'light');
const labels={seuil:['Chambre du seuil','Galerie des passages','Étude du blason','Maquette du seuil'],astre:['Cabinet de l’astre','Observatoire imaginaire','Sphère céleste','Croissant d’argent'],maree:['Chambre de la marée','Galerie des eaux','Formes de la marée','Courants de lumière']};
export function lunarRoom(t,floor=0){
 if(!labels[t?.theme])return null;floor=floor===1?1:0;const l=labels[t.theme];
 return {id:t.id,lunarScene:true,theme:t.theme,zone:floor?'upper':'hall',floor,width:5.85,depth:5.9,height:4.7,architecture:'lunar-tower',title:l[floor],desk:l[floor],role:'Visite culturelle locale',entry:{x:0,z:1.75},terminal:{x:99,z:99},exit:floor?null:{x:0,z:2.24,label:'Retour à la passerelle'},
 objects:[{kind:'sculpture',x:-1.55,z:-.85,w:1.20,h:.79,d:1.10}],stationLabels:[l[2+floor]],
 fixtures:[{kind:'stair-landing',x:1.52,z:-1.86,w:1.25,d:1.55,h:1.2}],
 portals:[{to:floor?'hall':'upper',x:1.50,z:-.38,label:floor?'Passage vers le RDC':'Passage vers l’étage 1'}]};
}
export function lunarFloorAction(r,p){return r?.lunarScene&&Math.hypot(r.portals[0].x-p.x,r.portals[0].z-p.z)<=.95;}
export function lunarObject(m,o,r){
 if(!r?.lunarScene||o?.kind!=='sculpture')return false;
 const {x,z,w,h,d}=o;
 m.box(x,0,z,w*.98,.09,d*.98,stone);m.box(x,.09,z,w*.88,h-.17,d*.88,oak);m.box(x,h-.08,z,w,.08,d,stone);
 if(r.theme==='seuil'){
  // Original heraldic redrawing/architectural study, no family claim.
  if(!r.floor){m.box(x,h,z,w*.82,.92,.14,oak);const face=z+.082,P=v=>[v[0],v[1],2*face-v[2]];addTuduriRelief({tri(a,b,c,col){m.tri(P(c),P(b),P(a),col)},quad(a,b,c,d,col){m.quad(P(d),P(c),P(b),P(a),col)}},x,h+.48,face,.74);}
  else{for(const s of [-1,1])m.box(x+s*.35,h,z,.19,.75,.26,stone);m.box(x,h+.75,z,.90,.15,.28,trim);}
 }else if(r.theme==='astre'){
  m.prism(x,h,z,.40,.09,trim,16);m.prism(x,h+.09,z,.09,.42,silver,12);
  const start=r.floor?Math.PI:0,count=r.floor?18:28,span=r.floor?Math.PI:Math.PI*2;
  for(let i=0;i<count;i++){const a=start+i*span/count,b=start+(i+1)*span/count,P=(a,R)=>[x+Math.cos(a)*R,h+.53+Math.sin(a)*R,z];
   m.quad(P(a,.40),P(b,.40),P(b,r.floor?.24:.34),P(a,r.floor?.24:.34),r.floor?silver:trim);}
 }else{
  for(let j=0;j<3;j++){const zz=z+(j-1)*.23;for(let i=0;i<12;i++){const a=-.48+i*.08,b=a+.08,Y=x=>h+.16+j*.13+(r.floor?.16:.11)*Math.sin(x*(r.floor?4:6)+j*(r.floor?1.5:1));
   m.quad([x+a,Y(a),zz-.06],[x+b,Y(b),zz-.06],[x+b,Y(b)+.025,zz+.06],[x+a,Y(a)+.025,zz+.06],j===1?silver:glass);}}
 }
 return true;
}
export function addLunarInterior(m,r){
 if(!r?.lunarScene)return false;
 const w=r.width,d=r.depth,H=r.height,t=.16,back=-d/2,front=d/2;
 const palette=r.theme==='seuil'?trim:r.theme==='astre'?silver:glass;
 m.box(0,-.12,0,w,.12,d,stone);
 // Low cost real stone slabs and central inlaid line.
 for(let i=0;i<5;i++)for(let j=0;j<5;j++){const dx=w/5,dz=d/5;m.box(-w/2+(i+.5)*dx,.003,-d/2+(j+.5)*dz,dx-.012,.004,dz-.012,(i+j)%2?stone:M([.75,.65,.52],'marble'));}
 for(const s of [-1,1])m.box(s*(w/2-t/2),0,0,t,H,d,stone);
 m.box(0,0,back+t/2,w,H,t,stone);
 // Front arch is genuinely open at ground floor. Upstairs a small window
 // recess is represented instead; floor changes are labeled portal actions.
 for(const s of [-1,1])m.box(s*(w/4+.55),0,front-t/2,w/2-1.10,H,t,stone);
 if(!r.floor)m.box(0,3.12,front-t/2,2.2,H-3.12,t,stone);
 else {m.box(0,0,front-t/2,2.2,1.1,t,stone);m.box(0,3.12,front-t/2,2.2,H-3.12,t,stone);m.box(0,1.1,front-t/2,2.18,2.02,.08,glass);}
 for(const s of [-1,1]){m.box(s*(w/2-.18),.06,0,.12,.19,d-.32,trim);m.box(s*(w/2-.18),H-.35,0,.11,.14,d-.32,palette);}
 // Explicit staircase landing: modelled local steps with collision footprint,
 // a portal at the approach transitions to the distinct upper room.
 const o=r.fixtures[0];
 for(let i=0;i<5;i++)m.box(o.x,0,o.z-o.d/2+(i+.5)*o.d/5,o.w,(5-i)*.18,o.d/5,stone);
 for(const s of [-1,1])m.box(o.x+s*(o.w/2-.05),.93,o.z,.065,.09,o.d,trim);
 // Clear landing meets an actual framed portal at y=.90, not a floating
 // panel. The explicit local action moves to the other floor map.
 m.box(o.x,.90,back+.20,1.10,2.10,.10,dark);
 for(const side of [-1,1])m.box(o.x+side*.57,.90,back+.23,.10,2.16,.16,palette);
 m.box(o.x,3.05,back+.24,1.29,.13,.20,palette);
 // Warm, real wall lamps and distinct material strips.
 for(const x of [-1.85,.0]){m.box(x,2.69,back+.21,.37,.11,.21,trim);m.box(x,2.78,back+.23,.25,.19,.13,lamp);}
 if(r.theme==='seuil'){for(const x of [-1.75,-.5])m.box(x,.55,back+.16,.11,2.3,.12,oak);}
 else if(r.theme==='astre'){for(let i=0;i<24;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12,P=(a,R)=>[-.9+Math.cos(a)*R,3.35+Math.sin(a)*R,back+.17];m.quad(P(a,.73),P(b,.73),P(b,.69),P(a,.69),silver);}}
 else {for(let j=0;j<4;j++)for(let i=0;i<16;i++){const a=-2.65+i*.23,b=a+.23,Y=x=>1.5+j*.22+.11*Math.sin(x*3+j);m.quad([a,Y(a),back+.18],[b,Y(b),back+.18],[b,Y(b)+.045,back+.18],[a,Y(a)+.045,back+.18],palette);}}
 lunarObject(m,r.objects[0],r);
 return true;
}
export function lunarLightFixtures(r,ceiling=true){
 if(!r?.lunarScene)return [];
 const fixtures=[-1.85,0].map(x=>({x,y:2.875,z:-r.depth/2+.23,power:1.04,kind:'lunar-sconce'}));
 if(ceiling)fixtures.push({x:0,y:r.height-.40,z:0,power:1.55,kind:'lunar-lamp'});
 return fixtures;
}
export function addLunarVault(m,r){
 if(!r?.lunarScene)return false;
 const H=r.height,w=r.width,d=r.depth;
 m.quad([-w/2,H,-d/2],[w/2,H,-d/2],[w/2,H,d/2],[-w/2,H,d/2],stone);
 for(const z of [-1.7,0,1.7])m.box(0,H-.22,z,w-.3,.20,.14,oak);
 m.box(0,H-.37,0,.78,.08,.22,trim);m.box(0,H-.40,0,.68,.032,.16,lamp);
 return true;
}
