// Explicitly virtual 3D guidance signs. Preserve the accepted route and landmark sightline.
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
export const SIGN_WIDTH=2.5,SIGN_HEIGHT=.94,SIGN_MIN_CENTER_DISTANCE=6,SIGN_MIN_CLEARANCE=2.8;
const LOOK_AHEAD=8,FOOTPRINT_HALF=SIGN_WIDTH/2+.05,FOOTPRINT_DEPTH=.25;
export const SIGN_FOCUS_CONE_DEGREES=10;
export function signClearOfFocus(sign,player,focusTarget){
 if(!finite(sign)||!finite(player))return false;
 if(!finite(focusTarget)||dist(player,focusTarget)<.1)return true;
 if(!Number.isFinite(sign.yaw))return false;
 const bearing=p=>Math.atan2(p.z-player.z,p.x-player.x);
 const angleWrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const center=bearing(sign),target=bearing(focusTarget),ux=Math.cos(sign.yaw),uz=-Math.sin(sign.yaw);
 const endpoints=[-FOOTPRINT_HALF,FOOTPRINT_HALF].map(u=>({x:sign.x+ux*u,z:sign.z+uz*u}));
 const halfAngle=Math.max(...endpoints.map(p=>Math.abs(angleWrap(bearing(p)-center))));
 return Math.abs(angleWrap(center-target))>=halfAngle+SIGN_FOCUS_CONE_DEGREES*Math.PI/180;
}
export function signVisibleFromPlayer(sign,player,focusTarget){
 return finite(sign)&&finite(player)&&dist(sign,player)>=SIGN_MIN_CENTER_DISTANCE&&signClearOfFocus(sign,player,focusTarget);
}
export function signFootprintIntersects(sign,box){
 if(!finite(sign)||!Number.isFinite(sign.yaw)||!finite(box)||!Number.isFinite(box.w)||!Number.isFinite(box.d)||box.w<=0||box.d<=0)return true;
 const u={x:Math.cos(sign.yaw),z:-Math.sin(sign.yaw)},v={x:-Math.sin(sign.yaw),z:-Math.cos(sign.yaw)},delta={x:box.x-sign.x,z:box.z-sign.z};
 for(const a of [{x:1,z:0},{x:0,z:1},u,v]){
  const board=FOOTPRINT_HALF*Math.abs(a.x*u.x+a.z*u.z)+FOOTPRINT_DEPTH*Math.abs(a.x*v.x+a.z*v.z);
  const obstacle=box.w*Math.abs(a.x)+box.d*Math.abs(a.z);
  if(Math.abs(delta.x*a.x+delta.z*a.z)>board+obstacle)return false;
 }
 return true;
}
export function signFootprintClear(sign,{ground,blocked,obstacles=[]}={}){
 if(!finite(sign)||!Number.isFinite(sign.yaw)||typeof ground!=='function'||typeof blocked!=='function'||!Array.isArray(obstacles))return false;
 if(obstacles.some(box=>signFootprintIntersects(sign,box)))return false;
 const ux=Math.cos(sign.yaw),uz=-Math.sin(sign.yaw),vx=-Math.sin(sign.yaw),vz=-Math.cos(sign.yaw);
 for(let i=0;i<=18;i++)for(let j=0;j<=4;j++){const u=-FOOTPRINT_HALF+i*2*FOOTPRINT_HALF/18,v=-FOOTPRINT_DEPTH+j*2*FOOTPRINT_DEPTH/4,x=sign.x+ux*u+vx*v,z=sign.z+uz*u+vz*v;if(blocked(x,z)||!Number.isFinite(ground(x,z)))return false}
 return true;
}
export function planDirectionalSigns(route,player,{ground,blocked,obstacles=[],focusTarget=null,maxSigns=3,clearance=SIGN_MIN_CLEARANCE}={}){
 if(!Array.isArray(route)||route.length<2||!route.every(finite)||!finite(player)||typeof ground!=='function'||typeof blocked!=='function'||!Number.isFinite(clearance))return [];
 const sideClearance=Math.max(SIGN_MIN_CLEARANCE,clearance);let signs=[];
 for(let i=1;i<route.length&&signs.length<maxSigns;i++){
 const a=route[i-1],b=route[i],len=dist(a,b);if(len<3)continue;
 const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len,rx=-dz,rz=dx;
 const projected=(player.x-a.x)*dx+(player.z-a.z)*dz;if(projected>=len-1.6)continue;
 const progress=clamp(projected,0,len),along=Math.min(len-1.6,Math.max(4,progress+LOOK_AHEAD));
 if(along-projected<2)continue;
 const cx=a.x+dx*along,cz=a.z+dz*along;if(dist({x:cx,z:cz},player)>55)continue;
 for(const side of [1,-1]){
 const x=cx+rx*sideClearance*side,z=cz+rz*sideClearance*side,y=ground(x,z),yaw=Math.atan2(-dx,-dz);
 if(!Number.isFinite(y)||!signVisibleFromPlayer({x,z,yaw},player,focusTarget))continue;
 if(!signFootprintClear({x,z,yaw},{ground,blocked,obstacles}))continue;
 const next=route[i+1],turn=next?Math.atan2(dx*(next.z-b.z)-dz*(next.x-b.x),dx*(next.x-b.x)+dz*(next.z-b.z)):0;
 signs.push({x,y,z,yaw,arrow:Math.abs(turn)<.45?'↑':turn>0?'→':'←',meters:Math.round(route.slice(i).reduce((sum,p,j,arr)=>j?sum+dist(p,arr[j-1]):sum,dist({x:cx,z:cz},b))),virtualOnly:true});break
 }
 }
 return signs
}
