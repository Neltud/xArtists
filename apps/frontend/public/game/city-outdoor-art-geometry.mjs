// Three static original sculptures. The complete solid geometry fits each
// matching circular collision footprint; pavements/inlays are flush.
import {outdoorArtWalk,outdoorArtWorks} from './city-outdoor-art.mjs';
import {materialColor} from './city-luxury.mjs';
import {monumentSignPixels} from './city-retail.mjs';
const M=materialColor;
const limestone=M([.68,.64,.56],'limestone'),white=M([.87,.82,.71],'limestone'),bronze=M([.78,.53,.27],'metal'),patina=M([.27,.45,.42],'metal'),silver=M([.61,.71,.75],'metal'),ink=M([.16,.19,.19],'stone'),gold=M([.92,.76,.44],'light');
function ring(m,w,rx,ry,c,tilt,phase){
 const N=32,K=8,point=(i,j)=>{
  const a=i*2*Math.PI/N+phase,b=j*2*Math.PI/K;
  const x=(rx+.095*Math.cos(b))*Math.cos(a),y=(ry+.095*Math.cos(b))*Math.sin(a),z=.095*Math.sin(b);
  return [w.x+x*Math.cos(tilt)-z*Math.sin(tilt),2.02+y,w.z+x*Math.sin(tilt)+z*Math.cos(tilt)];
 };
 for(let i=0;i<N;i++)for(let j=0;j<K;j++)m.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),c);
}
function ribbon(m,w){
 const N=42,P=(i,s)=>{
  const a=i*2*Math.PI/N,rad=1.13+s*.36*Math.cos(a/2);
  return [w.x+rad*Math.cos(a),2.06+rad*Math.sin(a),w.z+s*.36*Math.sin(a/2)+.18*Math.sin(a*2)];
 };
 for(let i=0;i<N;i++){const a=P(i,-1),b=P(i,1),c=P(i+1,1),d=P(i+1,-1);m.quad(a,b,c,d,bronze);m.quad(d,c,b,a,patina);}
 m.prism(w.x,.44,w.z,.23,.55,bronze,12,.17);
}
function strata(m,w){
 const colors=[M([.39,.31,.29],'stone'),M([.63,.43,.35],'stone'),white,M([.31,.44,.49],'stone'),limestone];
 for(let i=0;i<11;i++){
  const y=.44+i*.24,r=1.28-i*.047+.10*Math.sin(i*1.7),dx=.17*Math.sin(i*.9),dz=.16*Math.cos(i*.91);
  m.prism(w.x+dx,y,w.z+dz,r,.225,colors[i%colors.length],9,r*.93);
  m.prism(w.x+dx,y+.225,w.z+dz,r*.91,.015,i%3===0?bronze:ink,9,r*.90);
 }
}
function plaque(m,w,n){
 const z=w.z+1.60;
 m.box(w.x,.12,z,.15,.65,.15,bronze);
 m.box(w.x,.77,z,.94,.46,.13,ink);
 const g=monumentSignPixels(String(n).padStart(2,'0')),u=.044;
 for(const [col,row] of g.pixels){
  const x=w.x+(col-(g.width-1)/2)*u,y=1.0+(3-row)*u,r=u*.45;
  m.quad([x-r,y-r,z+.071],[x+r,y-r,z+.071],[x+r,y+r,z+.071],[x-r,y+r,z+.071],gold);
 }
}
export function addOutdoorArtWalk(m){
 const [x0,z0,x1,z1]=outdoorArtWalk.rect,x=(x0+x1)/2;
 m.box(x,.018,(z0+z1)/2,x1-x0,.035,z1-z0,limestone);
 m.box(x,.054,-94.5,x1-x0-.36,.012,3.0,white);
 for(const z of [-96.02,-92.98])m.box(x,.068,z,x1-x0-.4,.012,.055,bronze);
 for(const [i,w] of outdoorArtWorks.entries()){
  m.prism(w.x,.058,w.z,1.92,.12,white,28);
  m.prism(w.x,.178,w.z,1.57,.26,limestone,24,1.49);
  if(w.shape==='ribbon')ribbon(m,w);
  else if(w.shape==='rings'){ring(m,w,1.30,1.50,silver,.45,0);ring(m,w,1.15,1.42,bronze,-.93,Math.PI*.3);m.prism(w.x,.44,w.z,.31,.30,patina,12);}
  else strata(m,w);
  plaque(m,w,i+1);
  // Numbered brass wayfinding strip on the walk, no extra obstacle.
  m.box(w.x,.069,-94.5,.10,.01,2.4,bronze);
 }
}
