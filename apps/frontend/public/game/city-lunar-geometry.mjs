import {lunarTowers,LUNAR_BANK} from './city-lunar-access.mjs';
import {materialColor} from './city-luxury.mjs';
const M=materialColor,stone=M([.80,.75,.66],'limestone'),base=M([.34,.39,.45],'stone'),bronze=M([.61,.46,.28],'metal'),lamp=M([.95,.85,.66],'light');
export function addLunarCauseway(m){
 const x=109,w=6.2,top=z=>.15+1.9*Math.max(0,Math.min(1,(z-98)/20));
 // Raised stone causeway aligns existing terrace seam and the old bank at y2.05.
 const joints=[97.2,98,...Array.from({length:10},(_,i)=>100+i*2),118.2];
 for(let j=1;j<joints.length;j++){const z=joints[j-1],Z=joints[j],a=[x-w/2,top(z),z],b=[x+w/2,top(z),z],c=[x+w/2,top(Z),Z],d=[x-w/2,top(Z),Z];
  m.quad(a,d,c,b,stone);for(const [p,q] of [[a,d],[c,b]])m.quad([p[0],p[1]-.36,p[2]],p,q,[q[0],q[1]-.36,q[2]],base);
  for(const s of [-1,1]){const xx=x+s*(w/2-.055);m.quad([xx,top(z)+.87,z],[xx,top(Z)+.87,Z],[xx,top(Z)+.96,Z],[xx,top(z)+.96,z],bronze);m.box(xx,top(z),z,.09,.96,.09,bronze);}
  if(z>=100&&z%4===0)m.box(x,-.35,(z+Z)/2,2.0,top((z+Z)/2)+.04,1.3,base);
 }
 for(const s of [-1,1])for(const z of [99.2,106.2,113.2]){const xx=x+s*2.9;m.box(xx,top(z)+.91,z,.16,.13,.16,lamp);}
 // Protect the raised bank perimeter, leaving the central bridge connection.
 const rail=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),n=Math.ceil(l/2.5);
  for(let i=0;i<n;i++){const t=i/n,u=(i+1)/n,px=a[0]+dx*t,pz=a[1]+dz*t,X=a[0]+dx*u,Z=a[1]+dz*u;
   m.box(px,2.05,pz,.085,.96,.085,bronze);m.quad([px,2.91,pz],[X,2.91,Z],[X,3.0,Z],[px,3.0,pz],bronze);}
 };
 rail([90,118],[105.9,118]);rail([112.1,118],[128,118]);rail([90,118],[90,135.7]);rail([128,118],[128,135.7]);rail([90,135.7],[128,135.7]);
 // Same 5 physical risers/treads and front landing as collision/height plan.
 for(const t of lunarTowers){m.box(t.x,2.05,122.8125,2.4,.75,.025,stone);for(let i=0;i<5;i++){const z=120.8+(i+.5)*.4,h=(i+1)*.15;
  m.box(t.x,2.05,z,3.16,h,.4,stone);
  for(const s of [-1,1]){const x=t.x+s*1.52,y=2.05+h+.89;if(i%2===0)m.box(x,2.05+h,z,.05,.92,.05,bronze);m.quad([x,y,z-.21],[x,y,z+.21],[x,y+.08,z+.21],[x,y+.08,z-.21],bronze);m.quad([x-.04,y+.08,z-.21],[x+.04,y+.08,z-.21],[x+.04,y+.08,z+.21],[x-.04,y+.08,z+.21],bronze);}
 }}
}
