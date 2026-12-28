import {lunarLightFixtures} from './city-lunar-room.mjs';
import {mallLightFixtures} from './city-mall.mjs';
import {libraryLightFixtures} from './city-library.mjs';
// Small, local light rig. Coordinates match the geometry, in metres.
// The four brightest nearby sources fit both desktop and mobile WebGL budgets.
import {archiveLightRows} from './city-archives-plan.mjs';
import {buildings} from './city-map.mjs';
import {ceilingLightFixtures} from './city-interior-finishes.mjs';
export const corridorSconceRows=Object.freeze([-8.35,.35,9.1]);
export const emptyArchitecturalLights=new Float32Array(16);
const sideList=[-1,1];
const buildingById=new Map(buildings.map(b=>[b.id,b])),cache=new WeakMap();
export function galleryFixtures(room,{ceiling=true}={}){
 if(!room||![room.width,room.height,room.depth].every(n=>Number.isFinite(n)&&n>=4))return [];
 if(room.lunarScene)return lunarLightFixtures(room,ceiling);
 if(room.mallScene)return ceiling?mallLightFixtures(room):[];
 if(room.libraryScene)return ceiling?libraryLightFixtures(room):[];
 if(room.materialScene)return [-3.8,3.8].flatMap(x=>[-3.4,2.4].map(z=>({x,y:room.height-.56,z,power:1.30})));
 if(room.archiveScene)return archiveLightRows.map(z=>({x:0,y:5.60,z,power:1.35}));
 if(room.architecture==='museum-corridor'){
  const sconces=corridorSconceRows.flatMap(z=>sideList.map(side=>({x:side*(room.width/2-.82),y:room.height-1.30,z,power:1.04})));
  const b=buildingById.get(room.id);return ceiling&&b?[...sconces,...ceilingLightFixtures(room,b)]:sconces;
 }
 if(room.architecture==='museum-gallery'){
  return [-room.depth/2+3,0,room.depth/2-3].flatMap(z=>sideList.map(side=>({x:side*(room.width/2-.67),y:room.height-.75,z,power:.96})));
 }
 const legacy=sideList.map(side=>({x:side*room.width*.30,y:room.height-.54,z:-room.depth/2+.63,power:.80}));
 const building=buildingById.get(room.id);if(!building)return legacy;
 // Chandelier geometry is permanent; coffer strips only exist in the indoor
 // ceiling buffer (cutaway, inspection and overview do not gain ghost lights).
 const chandeliers=room.id==='dao'?[-room.depth*.30,0,room.depth*.28].map(z=>({x:0,y:room.height-(room.assemblyDome?3.70:1.10),z,power:2.55,kind:'chandelier'})):[];
 let stored=cache.get(room);if(!stored){stored={};cache.set(room,stored)}
 const key=ceiling?'indoor':'wide';
 if(!stored[key])stored[key]=Object.freeze([...legacy,...chandeliers,...(ceiling?ceilingLightFixtures(room,building):[])]);
 return stored[key];
}
export function packArchitecturalLights(room,observer,transform=p=>p,out=new Float32Array(16),options={}){
 out.fill(0);
 if(!observer||![observer.x,observer.z].every(Number.isFinite))return out;
 // Bounded selection: no per-fixture object copies or full sort every frame.
 const selected=[],scores=[];
 for(const p of galleryFixtures(room,options)){
  const score=((p.x-observer.x)**2+(p.z-observer.z)**2)/Math.sqrt(Math.abs(p.power)||1);
  let i=0;while(i<scores.length&&scores[i]<=score)i++;
  if(i>=4)continue;selected.splice(i,0,p);scores.splice(i,0,score);
  if(selected.length>4){selected.pop();scores.pop()}
 }
 const night=Number.isFinite(options.night)?Math.max(0,Math.min(1,options.night)):0;
 const gain=1+.18*night;
 for(let i=0;i<selected.length;i++){
  const p=selected[i],q=transform(p),j=i*4;
  out[j]=q.x;out[j+1]=q.y;out[j+2]=q.z;out[j+3]=p.power*gain;
 }
 return out;
}
