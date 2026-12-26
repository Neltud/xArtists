import {gateLocal} from './city-stadium-gates.mjs';
// Pure physical footprint, shared by collision and render without renderer imports.
const dimensionsCache=new WeakMap(),obstacleCache=new WeakMap();
export const entranceSeed=id=>[...id].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,2166136261);
export function entranceDimensions(b){
 let dims=dimensionsCache.get(b);if(dims)return dims;const seed=entranceSeed(b.id);
 dims=Object.freeze({width:2.66+(seed%101)*.0035,height:2.62+((seed>>>8)%127)*.0031});dimensionsCache.set(b,dims);return dims;
}
// The civic account hall has a tighter road forecourt: recess 20 cm further
// so its real pocket preserves the original 3.85 m legal parking approach.
export const entrancePlane=b=>b.door.z-(b.id==='account'?.98:.78);
export function entranceObstacles(b){
 if(b.id==='market')return [];
 let obstacles=obstacleCache.get(b);if(obstacles)return obstacles;const w=entranceDimensions(b).width,z=entrancePlane(b),half=w/2;
 obstacles=Object.freeze([-1,1].flatMap(s=>[
  {x:b.door.x+s*(half+half/2+.055),z:z+.12,w:half+.11,d:.22},
  {x:b.door.x+s*(half+.29),z:z-.75,w:.17,d:1.52}
 ]).map(Object.freeze));obstacleCache.set(b,obstacles);return obstacles;
}
export function entranceObstacle(b,x,z,r=0){
 if(b?.gate){const p=gateLocal(b,{x,z});return entranceObstacle(b.gate.local,p.x,p.z,r);}
 if(!b||b.id==='market'||Math.abs(x-b.door.x)>3.4+r||Math.abs(z-b.door.z)>2.5+r)return false;
 return entranceObstacles(b).some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r);
}
