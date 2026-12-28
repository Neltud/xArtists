// La mémoire des eaux: authorised original DAILY decor, not a financial module.
// Local coordinates are the authored Blender scene: x is cross-canal, y is
// distance along the canal; z is height. Only the two quays and bridge are walkable.
const OX=-200,OZ=-76,SX=1.15,SY=.85,Y0=.005;
export const waterMemoryPoint=(x,y,z=0)=>({x:OX-y,z:OZ-x*SX,y:z*SY+Y0});
export const waterMemoryLocal=(p)=>({x:(OZ-p.z)/SX,y:OX-p.x});
export const waterMemorySite=Object.freeze({id:'water-memory',name:'La mémoire des eaux',door:Object.freeze({x:OX+19.7,z:OZ-4.65*SX}),yaw:Math.PI/2,openAir:true});
const planRect=(id,u0,v0,u1,v1,color)=>{const a=waterMemoryPoint(u0,v0),b=waterMemoryPoint(u1,v1);return Object.freeze({id,rect:Object.freeze([Math.min(a.x,b.x),Math.min(a.z,b.z),Math.max(a.x,b.x),Math.max(a.z,b.z)]),color});};
// North-up physical footprint, drawn behind the route and player arrow.
export const waterMemoryMapAreas=Object.freeze([
 planRect('canal',-3.35,-26,3.35,74,'#28556c'),
 planRect('quay-north',3.35,-30,6.15,50,'#c7af86'),planRect('quay-south',-6.15,-30,-3.35,50,'#c7af86'),
 planRect('facade-north',6.15,-11,12.5,50,'#675c5b'),planRect('facade-south',-12.5,-11,-6.15,50,'#675c5b'),
 planRect('bridge',-4.5,8.17,4.5,10.69,'#e1cf9f'),planRect('book',4.86,-14.53,6.15,-12.97,'#f3d37e')
]);
const inRange=(v,a,b)=>v>=a&&v<=b;
const bridgeY=9.43,bridgeWidth=1.26;
const lamps=[-8,1,17.3,24,35],trees=[-10.7,4,14,21.5,32];
export function waterMemoryArea(p){const q=waterMemoryLocal(p);return inRange(q.y,-30,50)&&Math.abs(q.x)<=12.6;}
export function waterMemoryNear(p){return waterMemoryArea(p)||Math.hypot(p.x-waterMemorySite.door.x,p.z-waterMemorySite.door.z)<7;}
// Keep the distant skyline stable all the way to the western city boundary.
export function waterMemoryInView(p){const q=waterMemoryLocal(p);return inRange(q.y,-65,160)&&Math.abs(q.x)<53;}
const nearBox=(x,y,cx,cy,hw,hd,r)=>Math.abs(x-cx)<hw+r&&Math.abs(y-cy)<hd+r;
export function waterMemoryBlocked(x,z,r=.65){
 if(![x,z,r].every(Number.isFinite)||r<0)return true;
 if(x>OX+30+r||x<OX-74-r||Math.abs(z-OZ)>SX*(13+r))return false;
 const q=waterMemoryLocal({x,z}),u=q.x,v=q.y;
 // A vehicle can reach the forecourt, but not enter the pedestrian promenade.
 if(r>=2.2&&inRange(v,-24-r,55+r)&&Math.abs(u)<13+r)return true;
 // Water is physically bounded by the quay. Never mistake it for solid ground.
 const crossing=Math.abs(v-bridgeY)<=bridgeWidth-r&&Math.abs(u)<4.8+r&&v>0;
 if(inRange(v,-26-r,74+r)&&Math.abs(u)<3.35+r&&!crossing)return true;
 // Houses and the outer retaining boundaries are solid, with no side entry.
 if(inRange(v,-11-r,50+r)&&Math.abs(u)>6.08-r&&Math.abs(u)<12.5+r)return true;
 // The rear architecture ends at 66.5 m and the water at 74 m. The distant
 // mountain skyline is outside the playable city, never an invisible street obstacle.
 if(inRange(v,50-r,66.5+r)&&Math.abs(u)<13+r)return true;
 if(inRange(v,66.5-r,74+r)&&Math.abs(u)<9+r)return true;
 if(inRange(v,-26-r,50+r)){
  for(const s of [-1,1]){
   if(lamps.some(y=>nearBox(u,v,s*4.22,y,.19,.19,r)))return true;
   if(trees.some(y=>nearBox(u,v,s*5.35,y,.43,.43,r)))return true;
  }
  if(nearBox(u,v,5.80,-13.75,.94,.78,r))return true;
 }
 // Real raised parapets along the two sides of the bridge, not an invisible edge.
 if(Math.abs(u)<4.5+r&&[8.22,10.64].some(y=>Math.abs(v-y)<.13+r))return true;
 return false;
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function bridgeTop(u){return .74+2.55*Math.max(0,1-(u/4.5)**2)**.8;}
// Feet sit 4 cm above the authored stone finish, on the same height as the deck.
export function waterMemoryGround(p){
 const {x:u,y:v}=waterMemoryLocal(p),bank=.595*SY+Y0+.04-.15;
 if(Math.abs(v-bridgeY)<1.27&&Math.abs(u)<5.2){
  if(Math.abs(u)<=4.5)return bridgeTop(u)*SY+Y0+.04-.15;
  return bank+(bridgeTop(4.5)*SY+Y0+.04-.15-bank)*(1-smooth((Math.abs(u)-4.5)/.7));
 }
 if(Math.abs(u)>=3.35&&Math.abs(u)<=6.15&&inRange(v,-30,50))return bank*smooth((v+30)/5.5);
 return 0;
}
export function waterMemoryHorizon(p){const q=waterMemoryLocal(p);return smooth(Math.min((q.y+37)/8,(63-q.y)/8,(16-Math.abs(q.x))/4));}
// Match the original canal composition on arrival, then smoothly release into
// normal third-person controls as the player walks or turns.
export function waterMemoryFraming(p,yaw,aspect){
 const d=Math.hypot(p.x-waterMemorySite.door.x,p.z-waterMemorySite.door.z),a=Math.abs(Math.atan2(Math.sin(yaw-waterMemorySite.yaw),Math.cos(yaw-waterMemorySite.yaw))),blend=(1-smooth((d-.7)/4.3))*(1-smooth((a-.08)/.65));
 if(blend<.002)return null;
 const A=waterMemoryPoint(2.95,-22.3,3.8),B=waterMemoryPoint(.4,12,4.4);
 return {blend,eye:[A.x,A.y,A.z],center:[B.x,B.y,B.z],fov:aspect<1?Math.PI/2.5:Math.PI/3.3};
}
// Short orbit on the bridge keeps nearby facade columns and railing from
// occluding the player. Smoothly return to the ordinary follow camera.
export function waterMemoryBridgeFraming(p,yaw,eye,center,aspect){
 const {x:u,y:v}=waterMemoryLocal(p),blend=smooth((1.8-Math.abs(v-bridgeY))/.85)*smooth((6.0-Math.abs(u))/1.4);
 if(blend<.002)return null;
 const dx=eye[0]-p.x,dz=eye[2]-p.z,dist=Math.hypot(dx,dz),back=Math.min(dist,2.4),ratio=dist>0?back/dist:0;
 const ground=waterMemoryGround(p),e=[p.x+dx*ratio,Math.max(eye[1],ground+3.1),p.z+dz*ratio];
 const forward=Math.min(.85,back*.38),c=[p.x-Math.sin(yaw)*forward,center[1]+.28,p.z-Math.cos(yaw)*forward];
 return {blend,eye:e,center:c,fov:aspect<1?Math.PI/2.35:Math.PI/2.7};
}
export function waterMemoryApproach(){return [waterMemoryPoint(4.65,-39),waterMemoryPoint(4.65,-30),waterMemoryPoint(4.65,-24),waterMemorySite.door];}
// Pure source data adapter. Decode lazily when near the district; only fixed
// same-origin module supplied by the approved artwork is accepted by the caller.
const raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export function appendWaterMemoryModel(m,groups,M){
 let count=0;
 for(const g of groups){
  const P=raw(g.positions),N=raw(g.normals),I=raw(g.indices);
  if(P.byteLength!==g.vertices*6||N.byteLength!==g.vertices*3||I.byteLength!==g.triangles*6||g.vertices>=65536)throw Error('Water memory mesh length mismatch');
  const p=new Int16Array(P.buffer),n=new Int8Array(N.buffer),indices=new Uint16Array(I.buffer),start=m.p.length,normals=new Float32Array(indices.length*3);
  const color=M(g.color,g.name==='Full moon'?'celestialMoon':g.tag==='water'?'water':g.tag);
  // Keep authored background geometry beyond the western city boundary, not
  // alongside the stadium. Restore the distant mountain silhouette at scale.
  const background=!!g.background,mountain=background&&g.name!=='Full moon',sx=mountain?SX*.62:SX,sy=mountain?SY*1.35:SY,backdropOffset=background?100:0;
  const point=index=>{if(index>=g.vertices)throw Error('Water memory mesh index');const k=index*3;return [OX-p[k+1]/200-backdropOffset,p[k+2]/200*sy+Y0+(g.tag==='water'?.085:0),OZ-p[k]/200*sx]};
  for(let i=0;i<indices.length;i+=3){m.tri(point(indices[i]),point(indices[i+1]),point(indices[i+2]),color);
   for(let j=0;j<3;j++){const k=indices[i+j]*3,x=-n[k+1]/127,y=n[k+2]/127/sy,z=-n[k]/127/sx,d=Math.hypot(x,y,z)||1;normals[(i+j)*3]=x/d;normals[(i+j)*3+1]=y/d;normals[(i+j)*3+2]=z/d;} }
  (m.normalOverrides??=[]).push({start,normals});count+=g.triangles;
 }
 if(count>60000)throw Error('Water memory triangle budget');return count;
}
function box(m,x,y,z,w,d,h,c){const p=waterMemoryPoint(x,y,z);m.box(p.x,p.y,p.z,d,h*SY,w*SX,c);}
function flat(m,x0,x1,y0,y1,z,M){const A=waterMemoryPoint(x0,y0,z),B=waterMemoryPoint(x0,y1,z),C=waterMemoryPoint(x1,y1,z),D=waterMemoryPoint(x1,y0,z);m.quad([A.x,A.y,A.z],[B.x,B.y,B.z],[C.x,C.y,C.z],[D.x,D.y,D.z],M);}
// Landing ramps and safe visible barriers exist in both the detailed model and fallback.
export function appendWaterMemoryAccess(m,M){
 const stone=M([.56,.54,.49],'limestone'),bronze=M([.53,.39,.22],'metal'),lamp=M([.93,.78,.51],'light');
 for(const s of [-1,1]){
  const lo=s>0?3.35:-6.15,hi=s>0?6.15:-3.35;
  for(let i=0;i<12;i++){
   const a=-30+i*5.5/12,b=a+5.5/12,h=t=>.595*smooth((t+30)/5.5);
   const P=(u,t)=>{const q=waterMemoryPoint(u,t,h(t));return [q.x,q.y,q.z]};m.quad(P(lo,a),P(lo,b),P(hi,b),P(hi,a),stone);
  }
  box(m,s*4.75,-32,0,2.8,4,.09,stone);box(m,s*4.75,50,.59,2.8,.22,1.05,bronze);
  for(let j=0;j<=10;j++){const t=-24+j*7.1;if(Math.abs(t-bridgeY)<2.2)continue;box(m,s*3.39,t,.52,.11,.11,.65,bronze);}
 }
 box(m,0,-25.5,.58,6.7,.18,.22,bronze);
 for(const p of waterMemoryApproach()){m.box(p.x,.07,p.z,.18,.04,.18,lamp)}
 // The city path connects the existing western ring to the forecourt without
 // altering the canonical service road count.
 m.box(-168.5,.014,-81.35,27,.035,3.8,stone);
 for(let x=-156;x>-182;x-=3)m.box(x,.055,-81.35,.17,.026,.29,lamp);
}
export function appendWaterMemoryFallback(m,M){
 const water=M([.064,.19,.24],'water'),stone=M([.58,.51,.43],'limestone'),roof=M([.30,.18,.13],'stone'),bronze=M([.52,.40,.22],'metal'),glass=M([.91,.73,.45],'light');
 flat(m,-3.35,3.35,-26,74,.015,water);
 for(const s of [-1,1]){
  box(m,s*4.78,12,.06,2.86,76,.535,stone);
  for(let j=0;j<10;j++){const y=-8+j*5.5;box(m,s*8.6,y,.58,5.0,5.15,7+(j%3)*1.25,stone);box(m,s*8.6,y,7.58+(j%3)*1.25,5.3,5.4,.28,roof);for(let z=2;z<6;z+=2.2)box(m,s*6.08,y,z,.08,1.2,1.25,glass);}
  for(const y of lamps){box(m,s*4.22,y,.60,.24,.24,2.8,bronze);box(m,s*4.22,y,3.25,.35,.35,.39,glass);}
  for(const y of trees)box(m,s*5.35,y,.58,.86,.86,.55,stone);
 }
 for(let i=0;i<56;i++){const u=-4.5+9*i/55;box(m,u,bridgeY,bridgeTop(u)-.24,.18,2.52,.24,stone);for(const y of [8.22,10.64])box(m,u,y,bridgeTop(u),.18,.24,.75,bronze);}
 box(m,5.8,-13.75,.59,1.6,1.35,.94,stone);box(m,5.8,-13.75,1.42,1.88,1.55,.18,stone);
}
export function waterMemoryBookNear(p){const q=waterMemoryLocal(p);return q.x>3.32&&q.x<6.12&&Math.hypot(q.x-5.8,q.y+13.75)<2.6;}
