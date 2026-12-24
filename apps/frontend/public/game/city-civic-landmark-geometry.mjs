// Original procedural architecture, bounded by the matching landmark collision
// footprint. The monumental courtyards are freely walkable, interiors not yet
// authored. No outside model, affiliation, service, operational military assets.
import {civicLandmarks} from './city-civic-landmarks.mjs';
import {materialColor} from './city-luxury.mjs';
import {monumentSignPixels} from './city-retail.mjs';
const M=materialColor;
const stone=M([.80,.73,.60],'limestone'),ivory=M([.91,.86,.72],'limestone'),mortar=M([.55,.47,.38],'limestone'),slate=M([.18,.27,.39],'stone'),bronze=M([.73,.51,.22],'metal'),glass=M([.24,.39,.50],'glass'),wood=M([.29,.19,.12],'wood'),light=M([.98,.85,.58],'light'),ink=M([.17,.13,.10],'metal'),green=M([.33,.43,.31],'stone');
function label(m,a,y,z,width){
 const glyph=monumentSignPixels(a.short),u=Math.min(.09,width/glyph.width),x=a.x,sign=a.front,zz=z+sign*.055;
 for(let row=0;row<7;row++){
  const cols=glyph.pixels.filter(p=>p[1]===row).map(p=>p[0]).sort((a,b)=>a-b);
  for(let i=0;i<cols.length;){const start=cols[i];let end=start;while(i+1<cols.length&&cols[i+1]===end+1)end=cols[++i];i++;
   const x0=x+sign*(start-(glyph.width-1)/2)*u-sign*u*.48,x1=x+sign*(end-(glyph.width-1)/2)*u+sign*u*.48,Y=y+(3-row)*u;
   m.quad([x0,Y-u*.48,zz],[x1,Y-u*.48,zz],[x1,Y+u*.48,zz],[x0,Y+u*.48,zz],ink);
  }
 }
}
function dome(m,x,z,y,r,c){
 const rings=[[1,0],[1.08,.33],[1.01,.70],[.72,1.10],[.38,1.40],[.12,1.58]];
 const P=(f,v,a)=>[x+r*f*Math.cos(a),y+r*v,z+r*f*Math.sin(a)];
 for(let j=1;j<rings.length;j++)for(let i=0;i<12;i++){
  const a=i*Math.PI/6,b=a+Math.PI/6,[r0,h0]=rings[j-1],[r1,h1]=rings[j];
  m.quad(P(r0,h0,a),P(r0,h0,b),P(r1,h1,b),P(r1,h1,a),i%2?c:bronze);
 }
}
function window(m,x,z,w,y,h,front=1){
 m.box(x,y-.07,z,w+.14,h+.14,.12,mortar);m.box(x,y,z+front*.055,w,h,.07,glass);
 m.box(x,y+h*.46,z+front*.102,w-.05,.055,.05,bronze);
 m.box(x,y,z+front*.102,.055,h,.05,bronze);
}
function church(m,a){
 const {x,z,w,depth:d}=a,F=z+d/2-.08;
 // Cruciform silhouette, raised central drum and four smaller onion cupolas.
 m.box(x,.12,z,w-.3,.35,d-.3,stone);
 m.box(x,.47,z,6.65,5.25,d-.65,stone);
 m.box(x,.47,z,w-.5,4.76,6.1,ivory);
 m.box(x,5.22,z,w*.94,.20,6.35,mortar);
 m.box(x,5.72,z,6.9,.26,d-.38,mortar);
 m.prism(x,5.98,z,2.50,2.20,stone,16,2.44);
 for(let i=0;i<8;i++){const t=i*Math.PI/4;m.prism(x+2.40*Math.cos(t),6.30,z+2.40*Math.sin(t),.13,1.35,bronze,6,.10);}
 m.prism(x,8.18,z,2.60,.22,bronze,16,2.51);dome(m,x,z,8.4,2.25,slate);
 m.prism(x,11.93,z,.12,.87,bronze,10,.065);
 // Traditional three-bar cross, symbolic religious architecture only.
 m.box(x,12.76,z,.095,1.17,.095,bronze);m.box(x,13.50,z,.62,.075,.09,bronze);m.box(x,13.21,z,.85,.075,.09,bronze);m.box(x,12.97,z,.42,.075,.09,bronze);
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const X=x+sx*2.35,Z=z+sz*3.90;
  m.prism(X,5.98,Z,.81,1.10,ivory,12,.78);m.prism(X,7.08,Z,.88,.13,bronze,12,.85);dome(m,X,Z,7.21,.82,slate);m.prism(X,8.50,Z,.075,.46,bronze,8,.04);
 }
 // Portico, arches, front door and real stone relief.
 m.box(x,.49,F,2.0,2.92,.17,wood);m.box(x,3.33,F+.025,2.08,.16,.15,bronze);
 for(const s of [-1,1]){
  m.box(x+s*1.17,.40,F,.24,3.1,.24,ivory);
  window(m,x+s*2.25,F,.93,2.24,2.16);
  m.box(x+s*3.20,.50,z, .22,4.42,5.90,stone);
 }
 for(let i=0;i<12;i++){const t=i*Math.PI/12,u=t+Math.PI/12,P=(a,r)=>[x+r*Math.cos(a),3.48+r*Math.sin(a),F+.08];m.quad(P(t,1.16),P(u,1.16),P(u,.96),P(t,.96),bronze);}
 m.box(x,4.78,F,5.85,.57,.17,ivory);label(m,a,5.04,F,5.3);
}
function barracks(m,a){
 const {x,z,w,depth:d}=a,F=z-d/2+.12;
 // Low stone heritage complex: symmetrical two-storey wings, pitched
 // slate roofs and central clock/entry. No weapons, real units or flags.
 m.box(x,.12,z,w-.2,.28,d-.2,stone);
 for(const s of [-1,1]){
  const X=x+s*5.0;
  m.box(X,.4,z,5.85,5.15,d-.6,stone);
  m.box(X,5.55,z,5.96,.22,d-.45,ivory);
  // Hip roof planes on each wing.
  const A=[X-2.98,5.77,z-4.77],B=[X+2.98,5.77,z-4.77],C=[X+2.98,5.77,z+4.77],D=[X-2.98,5.77,z+4.77],P=[X,7.12,z-2.75],Q=[X,7.12,z+2.75];
  m.tri(A,B,P,slate);m.quad(B,C,Q,P,slate);m.tri(C,D,Q,slate);m.quad(D,A,P,Q,slate);
  for(const yy of [1.25,3.55])for(const dx of [-1.76,0,1.76])window(m,X+dx,F,1.14,yy,1.34,-1);
  m.box(X,3.08,F,5.8,.14,.16,mortar);
 }
 m.box(x,.40,z,4.18,7.32,d-.8,ivory);m.box(x,7.72,z,4.35,.24,d-.6,mortar);
 m.box(x,7.96,z,3.80,.36,d-.9,slate);
 m.box(x,.43,F,2.17,3.17,.16,wood);
 for(const s of [-1,1])m.box(x+s*1.2,.43,F,.24,3.45,.24,mortar);
 m.box(x,3.91,F,4.0,.48,.16,stone);label(m,a,4.15,F,3.7);
 for(let j=0;j<20;j++){const a=j*Math.PI/10,b=a+Math.PI/10,P=(t,r)=>[x+r*Math.cos(t),6.10+r*Math.sin(t),F-.09];m.quad(P(a,.83),P(b,.83),P(b,.75),P(a,.75),bronze);m.tri([x,6.1,F-.08],P(a,.75),P(b,.75),ink);}
 m.box(x,6.1,F-.12,.04,.57,.06,light);m.box(x+.19,6.10,F-.13,.40,.04,.06,light);
}
export function addCivicLandmarks(m){
 for(const a of civicLandmarks){
  const front=a.z+a.front*a.depth/2;
  m.box(a.x,.028,front+a.front*1.65,a.w-.2,.026,3.3,stone);
  m.box(a.x,.058,front+a.front*1.65,3.1,.012,3.3,ivory);
  for(const s of [-1,1])m.box(a.x+s*1.52,.072,front+a.front*1.65,.065,.01,3.3,bronze);
  if(a.id==='orthodox-church')church(m,a);else barracks(m,a);
 }
}
// Fine palace detailing fitted to the existing signature GLB (no registry or
// collision dimensions changed). Dormers sit in the corner pavilion mansards.
export function addParliamentExterior(m,b){
 if(b?.id!=='dao')return;
 const {x,z,w,depth:d,height:h}=b,F=z+d*.48+.21;
 for(const s of [-1,1]){
  const X=x+s*w*.378;
  for(const yy of [2.4,6.7,11.0])for(const dx of [-1.57,1.57]){
   const xx=X+dx;
   m.quad([xx-.025,yy+.10,F+.02],[xx+.025,yy+.10,F+.02],[xx+.025,yy+2.23,F+.02],[xx-.025,yy+2.23,F+.02],bronze);
   m.quad([xx-.80,yy+1.16,F+.02],[xx+.80,yy+1.16,F+.02],[xx+.80,yy+1.215,F+.02],[xx-.80,yy+1.215,F+.02],bronze);
   m.box(xx,yy+2.42,F,1.92,.13,.09,ivory);
  }
  for(const dx of [-1.32,1.32]){
   const xx=X+dx,zz=z+d*.432;
   m.box(xx,h*.802,zz,1.65,1.44,.95,stone);
   m.box(xx,h*.813,zz+.49,1.18,1.08,.06,glass);
   m.box(xx,h*.813,zz+.535,.045,1.08,.03,bronze);
   const y=h*.802+1.44;
   m.tri([xx-.91,y,zz+.51],[xx+.91,y,zz+.51],[xx,y+.43,zz+.51],slate);
   m.quad([xx-.91,y,zz-.54],[xx-.91,y,zz+.51],[xx,y+.43,zz+.51],[xx,y+.43,zz-.54],slate);
   m.quad([xx,y+.43,zz-.54],[xx,y+.43,zz+.51],[xx+.91,y,zz+.51],[xx+.91,y,zz-.54],slate);
  }
 }
 // Gold three-moon bas-relief set into the existing pediment, not floating.
 for(const dx of [-1.15,0,1.15]){
  const cy=9.30+(dx===0?.34:0),r=dx===0?.40:.29,Z=z+d*.48+.448;
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,t=a+Math.PI/8,P=(v,R)=>[x+dx+R*Math.cos(v),cy+R*Math.sin(v),Z];
   m.quad(P(a,r),P(t,r),P(t,r-.065),P(a,r-.065),bronze);
  }
 }
 // Pedestrian forecourt geometry is flat and within the existing approach.
 m.box(x,.076,z+d/2+3.1,5.3,.014,5.9,stone);
 for(const s of [-1,1])m.box(x+s*2.35,.094,z+d/2+3.1,.055,.01,5.75,bronze);
}
