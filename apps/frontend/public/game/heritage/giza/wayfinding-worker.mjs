import {findVirtualRoute} from './virtual-wayfinding.mjs';
import {triangleGround} from './giza-ground.mjs';
let terrain=null,collision=null;
function height(x,z){return triangleGround(terrain,x,z)}
self.onmessage=e=>{const m=e.data;if(m?.type==='setup'){terrain=m.terrain;collision=m.collision;return;}if(m?.type!=='route'||!terrain||!Array.isArray(collision))return;let route=null;try{const t=terrain,blocked=(x,z)=>collision.some(c=>Math.abs(x-c.x)<c.w&&Math.abs(z-c.z)<c.d);route=findVirtualRoute(m.start,m.goal,{blocked,ground:height,bounds:[t.xmin+8,t.zmin+8,t.xmin+(t.nx-1)*t.spacing-8,t.zmin+(t.nz-1)*t.spacing-8]});}catch{}self.postMessage({type:'route',id:m.id,route});};
