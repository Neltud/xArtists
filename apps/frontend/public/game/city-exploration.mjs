import {gateDirection} from './city-stadium-gates.mjs';
// Fixed-step jump and north-up minimap: no new traversal or collision permissions.
export const JUMP_SPEED=5.1,JUMP_GRAVITY=14.5,JUMP_MAX=JUMP_SPEED*JUMP_SPEED/(2*JUMP_GRAVITY);
export const groundJump=()=>({height:0,velocity:0});
export function startJump(state,ceiling=JUMP_MAX){
 if(state.height>0||state.velocity!==0||!Number.isFinite(ceiling)||ceiling<.18)return state;
 return {height:0,velocity:Math.min(JUMP_SPEED,Math.sqrt(2*JUMP_GRAVITY*ceiling))};
}
export function stepJump(state,dt,ceiling=JUMP_MAX){
 if(!Number.isFinite(dt)||dt<=0||dt>.1)return state;
 if(state.height===0&&state.velocity===0)return state;
 if(!Number.isFinite(ceiling)||ceiling<=0)return groundJump();
 let height=state.height+state.velocity*dt-.5*JUMP_GRAVITY*dt*dt,velocity=state.velocity-JUMP_GRAVITY*dt;
 if(height>=ceiling){height=ceiling;velocity=Math.min(0,velocity)}
 return height<=0&&velocity<=0?groundJump():{height:Math.max(0,height),velocity};
}
export const isAirborne=state=>state.height>0||state.velocity!==0;
// Platform-style control. A tap produces a short hop, a hold retains the
// existing full-height ballistic jump. Buffer only an explicitly pressed
// jump in the final 140ms of a descent; never grant a mid-air extra jump.
export const JUMP_BUFFER=.14,JUMP_TAP_HEIGHT=.12,JUMP_CUT_SPEED=2.50;
export function pressControlledJump(state,ceiling=JUMP_MAX){
 if(!Number.isFinite(ceiling)||ceiling<.18)return {jump:state,buffer:0};
 if(!isAirborne(state))return {jump:startJump(state,ceiling),buffer:0};
 const landing=state.velocity<0?(state.velocity+Math.sqrt(state.velocity**2+2*JUMP_GRAVITY*state.height))/JUMP_GRAVITY:Infinity;
 return {jump:state,buffer:landing<=JUMP_BUFFER?JUMP_BUFFER:0};
}
export function stepControlledJump(state,buffer,held,dt,ceiling=JUMP_MAX,allowed=true){
 if(!allowed||!Number.isFinite(ceiling)||ceiling<.18)return {jump:stepJump(state,dt,ceiling),buffer:0};
 if(!Number.isFinite(dt)||dt<=0||dt>.1)return {jump:state,buffer:0};
 const airborne=isAirborne(state);
 // Preserve a small minimum rise for a tap done between physics frames.
 let next=state;
 if(!held&&state.height>=JUMP_TAP_HEIGHT&&state.velocity>JUMP_CUT_SPEED)next={height:state.height,velocity:JUMP_CUT_SPEED};
 next=stepJump(next,dt,ceiling);
 const remaining=Math.max(0,(Number.isFinite(buffer)?buffer:0)-dt);
 if(airborne&&!isAirborne(next)&&buffer>0)return {jump:startJump(next,ceiling),buffer:0};
 return {jump:next,buffer:remaining};
}

export function directionArrow(ctx,x,y,heading,size=7){
 ctx.save();ctx.translate(x,y);ctx.rotate(Number.isFinite(heading)?heading:0);ctx.lineJoin='round';
 ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(size*.66,size*.70);ctx.lineTo(0,size*.35);ctx.lineTo(-size*.66,size*.70);ctx.closePath();
 ctx.fillStyle='#fff4d8';ctx.strokeStyle='#19122c';ctx.lineWidth=1.6;ctx.stroke();ctx.fill();ctx.restore();
}
export function localMapProjection(player,width,height,radius=30){
 const scale=Math.min(width,height)/(radius*2);
 return {scale,x:x=>width/2+(x-player.x)*scale,z:z=>height/2+(z-player.z)*scale};
}
export function drawStreetMiniMap(ctx,{player,heading,roads,buildings,shoppingSites=[],areas=[],route=[],target=null,entrances=[]}){
 const w=ctx.canvas.width,h=ctx.canvas.height,{x:X,z:Z,scale}=localMapProjection(player,w,h);
 ctx.save();ctx.fillStyle='#191728';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#484254';ctx.lineWidth=3;ctx.lineCap='round';ctx.lineJoin='round';
 for(const road of roads){ctx.beginPath();for(const [i,[x,z]] of road.path.entries())i?ctx.lineTo(X(x),Z(z)):ctx.moveTo(X(x),Z(z));ctx.stroke()}
 for(const a of areas){const [x0,z0,x1,z1]=a.rect;ctx.fillStyle=a.color;ctx.fillRect(X(x0),Z(z0),(x1-x0)*scale,(z1-z0)*scale)}
 for(const b of [...buildings,...shoppingSites]){if(Math.abs(b.x-player.x)>70||Math.abs(b.z-player.z)>70)continue;ctx.fillStyle='rgb('+b.color.map(v=>Math.round(v*180+32)).join(',')+')';ctx.fillRect(X(b.x-b.w/2),Z(b.z-b.depth/2),b.w*scale,b.depth*scale)}
 for(const g of entrances){const x=X(g.door.x),z=Z(g.door.z);if(x<8||x>w-8||z<15||z>h-8)continue;ctx.fillStyle='#d5ff9b';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText(gateDirection(g),x,z-5);ctx.fillRect(x-2,z-2,4,4)}
 if(route.length>1){ctx.strokeStyle='#c9ff80';ctx.lineWidth=2;ctx.beginPath();route.forEach((p,i)=>i?ctx.lineTo(X(p.x),Z(p.z)):ctx.moveTo(X(p.x),Z(p.z)));ctx.lineWidth=5;ctx.strokeStyle='#101822';ctx.stroke();ctx.lineWidth=2.5;ctx.strokeStyle='#c9ff80';ctx.stroke()}
 if(target){const x=X(target.door.x),z=Z(target.door.z),cx=Math.max(9,Math.min(w-9,x)),cz=Math.max(9,Math.min(h-9,z));ctx.strokeStyle='#e1ff9d';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cz,5,0,Math.PI*2);ctx.stroke()}
 directionArrow(ctx,w/2,h/2,heading,9);
 ctx.fillStyle='#ddd0eb';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText('N',w/2,13);
 ctx.fillStyle='#bba9cc';ctx.font='10px system-ui';ctx.textAlign='left';ctx.fillText('30 m',6,h-6);ctx.restore();
}
