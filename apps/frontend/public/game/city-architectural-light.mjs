// Small, local light rig. Coordinates match the geometry, in metres.
// The four brightest nearby sources fit both desktop and mobile WebGL budgets.
import {archiveLightRows} from './city-archives-plan.mjs';
export const corridorSconceRows=Object.freeze([-8.35,.35,9.1]);
export const emptyArchitecturalLights=new Float32Array(16);
const sideList=[-1,1];
export function galleryFixtures(room){
 if(!room||![room.width,room.height,room.depth].every(n=>Number.isFinite(n)&&n>=4))return [];
 if(room.materialScene)return [-3.8,3.8].flatMap(x=>[-3.4,2.4].map(z=>({x,y:room.height-.56,z,power:1.30})));
 if(room.archiveScene)return archiveLightRows.map(z=>({x:0,y:5.60,z,power:1.35}));
 if(room.architecture==='museum-corridor'){
  return corridorSconceRows.flatMap(z=>sideList.map(side=>({x:side*(room.width/2-.82),y:room.height-1.30,z,power:1.04})));
 }
 if(room.architecture==='museum-gallery'){
  return [-room.depth/2+3,0,room.depth/2-3].flatMap(z=>sideList.map(side=>({x:side*(room.width/2-.67),y:room.height-.75,z,power:.96})));
 }
 return sideList.map(side=>({x:side*room.width*.30,y:room.height-.54,z:-room.depth/2+.63,power:.80}));
}
export function packArchitecturalLights(room,observer,transform=p=>p,out=new Float32Array(16)){
 out.fill(0);
 if(!observer||![observer.x,observer.z].every(Number.isFinite))return out;
 galleryFixtures(room).map(p=>({...p,score:(p.x-observer.x)**2+(p.z-observer.z)**2}))
  .sort((a,b)=>a.score-b.score).slice(0,4).forEach((p,i)=>{
   const q=transform(p);out.set([q.x,q.y,q.z,p.power],i*4);
  });
 return out;
}
