import {addTideAstrolabe} from './city-tide-astrolabe.mjs';
// Original growing city: botanical detail constrained to existing planters and skyline.
import {gardenTreeProfile,gardenTreePoint} from './city-garden-botany.mjs';
import {gardenSites} from './city-map.mjs';
import {materialColor,foliageColor,scaleMaterial} from './city-luxury.mjs';
const TAU=Math.PI*2;
const rand=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const greens=[[.16,.32,.20],[.23,.43,.27],[.30,.51,.31],[.40,.56,.27],[.19,.39,.39]];
const petals=[[.88,.55,.72],[.97,.78,.36],[.66,.78,.93],[.91,.90,.70]];
function leaflet(m,x,y,z,a,length,width,color,rise){
 const dx=Math.cos(a),dz=Math.sin(a),tip=[x+dx*length,y+rise,z+dz*length],mid=[x+dx*length*.52,y+rise*.64,z+dz*length*.52];
 const l=[mid[0]-dz*width,mid[1]-.025,mid[2]+dx*width],r=[mid[0]+dz*width,mid[1]-.025,mid[2]-dx*width];
 m.tri([x,y,z],l,mid,color);m.tri([x,y,z],mid,r,scaleMaterial(color,.81));
 m.tri(l,tip,mid,color);m.tri(mid,tip,r,scaleMaterial(color,.86));
}
// Four tapered boughs, each carrying a fan of seven folded leaves.
// The wind anchor matches the garden crowns in city-luxury.
function gardenBoughs(m,x,z,seed,form){
 // One static transform for both wood and leaf facets, preserving their joins.
 const original=m;
 m={tri(a,b,c,color){original.tri(...[a,b,c].map(q=>gardenTreePoint(q,x,z,form)),color)}};
 const turn=rand(seed)*TAU;
 const bark=foliageColor(form.bark,1.8,.85);
 for(let j=0;j<4;j++){
  const a=turn+j*2.399963,dx=Math.cos(a),dz=Math.sin(a);
  const reach=1.07+rand(seed+31*j)*.14;
  const height=2.35+j*.39+rand(seed+11*j)*.14;
  const fork=1.53+.16*j;
  const point=t=>[x+dx*reach*t,fork+(height-fork)*t,z+dz*reach*t];
  const ring=(t,r)=>Array.from({length:3},(_,k)=>{
   const [px,py,pz]=point(t),angle=k*TAU/3,lateral=r*Math.cos(angle);
   return [px-dz*lateral,py+r*Math.sin(angle),pz+dx*lateral];
  });
  const root=ring(0,.068),tip=ring(1,.018);
  for(let k=0;k<3;k++){
   const next=(k+1)%3,color=scaleMaterial(bark,k===0?1.18:.82);
   m.tri(root[k],tip[k],root[next],color);
   m.tri(root[next],tip[k],tip[next],color);
  }
  const tone=form.leaf.map(v=>v*(.94+.12*rand(seed+j*19)));
  for(let k=0;k<7;k++){
   const t=1-.042*Math.abs(k-3),[px,py,pz]=point(t);
   const length=.28+.18*rand(seed+17*j+k);
   const angle=a+(k-3)*.51;
   const rise=(k%2 ? .24:-.09)+.09*rand(seed-k);
   const color=scaleMaterial(foliageColor(tone,1.8,.85),.82+.08*j+.12*(k%2));
   leaflet(m,px,py,pz,angle,length,length*.22*form.width,color,rise);
  }
 }
}
export function addBotanicalCanopies(m){
 for(const [i,g] of gardenSites.entries())for(const side of [-1,1])for(const dz of [-3.6,3.6]){
  const x=g.x+side*5.8,z=g.z+dz,seed=i*31+side*9+dz;
  // Ferns and flowers stay inside the existing .66m collision planter.
  for(let j=0;j<10;j++){
   const a=j*TAU/10+rand(seed+j)*.5,r=.30+rand(seed+j*2)*.08;
   const px=x+r*Math.cos(a),pz=z+r*Math.sin(a),h=.14+rand(seed+j*3)*.17;
   leaflet(m,px,.47,pz,a,.15,.035,greens[j%greens.length],h);
   leaflet(m,px,.48,pz,a+.75,.12,.026,greens[(j+1)%greens.length],h*.7);
   const flower=petals[(i+j)%petals.length];
   if(j%2===0)for(let k=0;k<5;k++)leaflet(m,px,.48+h,pz,k*TAU/5,.065,.028,flower,.015);
  }
  gardenBoughs(m,x,z,seed,gardenTreeProfile(g,side,dz));
 }
}
export function addEcoSkyline(m,bounds){
 const compact=globalThis.matchMedia?.('(max-width: 850px)')?.matches??false;
 addTideAstrolabe(m,bounds,materialColor,compact);
 const glass=materialColor([.22,.42,.48],'glass'),silver=materialColor([.64,.70,.70],'metal'),light=materialColor([.45,.90,.82],'light');
 // Beyond the collision boundary: silhouette towers with terraced gardens and luminous crowns.
 for(const side of [-1,1])for(let i=0;i<5;i++){
  const x=(side<0?bounds.minX:bounds.maxX)+side*(27+i%2*13),z=-58+i*33,seed=i+side*7;
  const height=25+rand(seed)*18,r=3.1+rand(seed*2)*1.8;
  m.prism(x,-.3,z,r,height,glass,12,r*.68);
  for(let j=1;j<=4;j++){
   const y=height*j/5,radius=r*(1.12-j*.05);
   m.prism(x,y,z,radius,.23,silver,12);
   m.prism(x,y+.24,z,radius*.98,.12,light,12);
   for(let k=0;k<7;k++){
    const a=k*TAU/7+j,dx=x+Math.cos(a)*radius*.76,dz=z+Math.sin(a)*radius*.76;
    m.prism(dx,y+.38,dz,.37,.67,greens[(j+k)%greens.length],7,.08);
   }
  }
  m.prism(x,height-.3,z,r*.70,2.4,silver,12,r*.20);
  m.prism(x,height+2.1,z,.17,3.8,light,8,.025);
 }
}

export function birdFlock(seconds,hour=12){
 const t=Number.isFinite(seconds)?seconds:0,day=hour>=6&&hour<18;
 const sites=[{x:0,z:0},...gardenSites], birds=[];
 for(const [i,g] of sites.entries())for(let j=0;j<(day?5:2);j++){
  const a=t*(.39+i*.013)+i*1.7+j*.39,r=3.5+j*.75,rx=i===0?r*2:r,rz=r*.62;
  birds.push({id:i*5+j,x:g.x+Math.cos(a)*rx,z:g.z+Math.sin(a)*rz,y:6.4+j*.44+Math.sin(a*2+j)*.48,
   heading:Math.atan2(-Math.sin(a)*rx,Math.cos(a)*rz),wing:Math.sin(t*(11+j*.7)+i*3+j),color:j%3===0?[.72,.76,.76]:[.25,.31,.36],size:.19+j*.009});
 }
 return birds;
}
export function addBirdFlock(m,player,seconds,hour,{reduced=false,performance=false}={}){
 if(reduced)return;
 const birds=birdFlock(seconds,hour).filter(b=>Math.hypot(b.x-player.x,b.z-player.z)<(performance?35:65));
 for(const b of birds.slice(0,performance?6:20)){
  const co=Math.cos(b.heading),si=Math.sin(b.heading),P=(x,y,z)=>[b.x+(x*co+z*si)*b.size,b.y+y*b.size,b.z+(z*co-x*si)*b.size];
  const c=b.color,body=c.map(v=>v*.82),dark=c.map(v=>v*.60);
  m.tri(P(0,.22,.85),P(-.32,0,-.55),P(.32,0,-.55),body);
  m.tri(P(0,-.18,.85),P(.32,0,-.55),P(-.32,0,-.55),body);
  m.tri(P(-.20,0,-.18),P(-.34,0,-1),P(0,0,-.73),dark);
  m.tri(P(.20,0,-.18),P(0,0,-.73),P(.34,0,-1),dark);
  for(const s of [-1,1]){
   const h=b.wing*.94,base=P(s*.16,0,.2),lead=P(s*.78,h*.52,.31),tip=P(s*1.55,h,-.14),trail=P(s*.60,h*.48,-.55);
   m.tri(base,lead,trail,c);m.tri(lead,tip,trail,c);
   m.tri(trail,tip,P(s*1.25,h*.88,-.43),dark);
  }
 }
}
