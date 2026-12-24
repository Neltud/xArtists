// Original geometry, no third-party assets, no governance or voting action.
import {materialColor} from './city-luxury.mjs';
const M=materialColor;
const stone=M([.87,.81,.69],'limestone'),ivory=M([.95,.89,.76],'limestone'),gold=M([.76,.52,.24],'metal'),walnut=M([.33,.18,.10],'wood'),dark=M([.22,.13,.09],'wood'),lamp=M([.99,.87,.61],'light');
const velvet=[[.49,.12,.20],[.14,.29,.45],[.22,.37,.31]].map(c=>M(c,'fabric'));
function orientedBox(m,s,x,y,z,w,h,d,c){
 const cos=Math.cos(s.theta),sin=Math.sin(s.theta),P=(u,v,Y)=>[s.x+(u+x)*cos+(v+z)*sin,Y,s.z-(u+x)*sin+(v+z)*cos];
 const a=P(-w/2,-d/2,y),b=P(w/2,-d/2,y),e=P(-w/2,d/2,y),f=P(w/2,d/2,y),up=p=>[p[0],p[1]+h,p[2]];
 m.quad(a,b,up(b),up(a),c);m.quad(b,f,up(f),up(b),c);m.quad(f,e,up(e),up(f),c);m.quad(e,a,up(a),up(e),c);m.quad(up(a),up(b),up(f),up(e),c);
}
export function addParliamentChamber(m,room){
 if(room.id!=='dao'||room.zone!=='wing')return;
 for(const f of room.fixtures){
  const w=f.seatW,d=f.seatD,c=velvet[f.color];
  orientedBox(m,f,0,0,0,w,f.h-.13,d,walnut);
  orientedBox(m,f,0,f.h-.13,-.09,w-.10,.18,d-.24,c);
  orientedBox(m,f,0,f.h+.05,d*.38,w-.06,.58,.13,c);
  orientedBox(m,f,0,f.h+.61,d*.38,w,.07,.17,gold);
  for(const s of [-1,1])orientedBox(m,f,s*(w/2-.07),f.h+.04,0,.13,.20,d*.77,dark);
  orientedBox(m,f,0,f.h+.04,-d*.39,w-.08,.075,.16,gold);
 }
 // Flush ceremonial floor and inlaid arcs around the lectern, not an
 // unwalkable raised platform. The actual terminal remains at the tribune.
 m.box(0,.026,-10.0,12.0,.018,5.1,walnut);
 m.box(0,.047,-10.0,11.8,.008,4.92,velvet[0]);
 const P=(r,a,y)=>[r*Math.sin(a),y,-8.6+r*Math.cos(a)];
 for(let j=0;j<20;j++){const a=-Math.PI*.45+j*Math.PI*.9/20,b=a+Math.PI*.9/20;
  for(const r of [4.9,14.95])m.quad(P(r,a,.052),P(r,b,.052),P(r-.055,b,.052),P(r-.055,a,.052),gold);
 }
 for(const s of [-1,1]){
  const x=s*5.2,z=-room.depth/2;
  m.prism(x,.12,z,.47,.28,walnut,12,.44);
  m.prism(x,.40,z,.30,6.35,stone,16,.255);
  m.prism(x,6.75,z,.39,.30,gold,12,.42);
 }
 // Colonnaded semicircular apse fascia above the presidential desk.
 const y=6.9;
 for(let j=0;j<22;j++){
  const a=-Math.PI/2+j*Math.PI/22,b=a+Math.PI/22;
  const p=(r,t,Y)=>[r*Math.sin(t),Y,-room.depth/2+r*Math.cos(t)];
  m.quad(p(6.1,a,y),p(6.1,b,y),p(5.74,b,y),p(5.74,a,y),gold);
  m.quad(p(6.1,a,y),p(6.1,b,y),p(6.1,b,y+.36),p(6.1,a,y+.36),stone);
 }
 // A restrained three-moon civic relief above the actual front wall.
 for(const x of [-1.25,0,1.25])for(let i=0;i<16;i++){
  const a=i*Math.PI/8,b=a+Math.PI/8,r=x===0?.47:.34,z=-room.depth/2+.24,P=(t,R)=>[x+R*Math.cos(t),7.8+R*Math.sin(t),z];
  m.quad(P(a,r),P(b,r),P(b,r-.08),P(a,r-.08),gold);
 }
}
// Independent ceiling buffer: broad pendentive ring, coffered curved dome,
// oculus and a brass radial pattern. Invisible from wide overhead view.
export function addAssemblyDome(m,room){
 const H=room.height,R=11.6,N=32,centerZ=-.7,spring=H-2.85,Ring=(r,a,y)=>[r*Math.cos(a),y,centerZ+r*Math.sin(a)];
 const plaster=M([.84,.77,.65],'plaster'),coffer=M([.66,.57,.45],'limestone');
 // Four corner regions link the round dome into the rectangular room.
 for(let i=0;i<N;i++){
  const a=i*Math.PI*2/N,b=(i+1)*Math.PI*2/N,rad=t=>Math.min(room.width/2/Math.max(.00001,Math.abs(Math.cos(t))),((Math.sin(t)>0?room.depth/2-centerZ:room.depth/2+centerZ))/Math.max(.00001,Math.abs(Math.sin(t))));
  m.quad(Ring(R,a,spring),Ring(R,b,spring),Ring(rad(b),b,spring),Ring(rad(a),a,spring),plaster);
  m.quad(Ring(R,a,spring-.08),Ring(R,b,spring-.08),Ring(R-.24,b,spring-.08),Ring(R-.24,a,spring-.08),gold);
 }
 for(let row=0;row<5;row++){
  const a0=row*Math.PI/2/5,a1=(row+1)*Math.PI/2/5;
  const r0=R*Math.cos(a0),r1=Math.max(1.0,R*Math.cos(a1)),y0=spring+2.65*Math.sin(a0),y1=spring+2.65*Math.sin(a1);
  for(let i=0;i<N;i++){
   const a=i*Math.PI*2/N,b=(i+1)*Math.PI*2/N;
   m.quad(Ring(r0,a,y0),Ring(r0,b,y0),Ring(r1,b,y1),Ring(r1,a,y1),(i+row)%2?plaster:coffer);
   const slit=.012;
   m.quad(Ring(r0,a,y0-.018),Ring(r0,a+slit,y0-.018),Ring(r1,a+slit,y1-.018),Ring(r1,a,y1-.018),gold);
  }
 }
 for(let i=0;i<N;i++){const a=i*Math.PI*2/N,b=(i+1)*Math.PI*2/N; m.tri([0,H-.21,centerZ],Ring(1.0,a,H-.21),Ring(1.0,b,H-.21),lamp);}
 return 5*N;
}
