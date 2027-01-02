export const route = [[0,5],[-10,-5],[9,-14]];
export function move(pos,forward,right,yaw,dt){
 const step=4.8*Math.min(dt,.05)/Math.max(1,Math.hypot(forward,right));
 const x=pos.x+step*(right*Math.cos(yaw)-forward*Math.sin(yaw));
 const z=pos.z-step*(forward*Math.cos(yaw)+right*Math.sin(yaw));
 return {x:Math.min(14,Math.max(-14,x)),z:Math.min(18,Math.max(-18,z))};
}
export function guide(pos,index,yaw,path=route){
 if(index>=path.length)return null;
 const [x,z]=path[index],dx=x-pos.x,dz=z-pos.z;
 return {distance:Math.hypot(dx,dz),angle:Math.atan2(dx,-dz)+yaw};
}

// Keep each integration step below 50 ms, even on a slow software renderer.
export function timeSteps(seconds){
 const elapsed=Math.max(0,Math.min(.4,seconds));
 const count=Math.max(1,Math.ceil(elapsed/.05));
 return {count,dt:elapsed/count};
}
