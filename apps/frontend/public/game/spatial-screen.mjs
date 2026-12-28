import {wallScreenCorners} from './city-wall-terminal.mjs';
// Project an actual DOM surface onto a world-space screen. No financial or wallet bridge.
export function screenCorners(room){
 if(room.wallScreen)return wallScreenCorners(room.wallScreen);
 const z=room.terminal.z-1.6;
 return [[-2.7,3.8,z],[2.7,3.8,z],[2.7,1.05,z],[-2.7,1.05,z]];
}
export function projectScreen(corners,view,projection,width,height){
 const mul=(m,v)=>[0,1,2,3].map(i=>m[i]*v[0]+m[i+4]*v[1]+m[i+8]*v[2]+m[i+12]*v[3]);
 if(!(width>0&&height>0))return null;
 const points=corners.map(v=>mul(projection,mul(view,[...v,1])));
 if(points.some(p=>!p.every(Number.isFinite)||p[3]<=.01))return null;
 const result=points.map(p=>({x:(p[0]/p[3]*.5+.5)*width,y:(.5-p[1]/p[3]*.5)*height}));
 if(result.some(p=>p.x<0||p.x>width||p.y<0||p.y>height))return null;
 const area=result.reduce((a,p,i)=>{const q=result[(i+1)%4];return a+p.x*q.y-q.x*p.y},0)/2;
 return area>100?result:null;
}
// Homography from a rectangular CSS element to four projected corners.
export function screenTransform(points,width,height){
 if(!points||points.length!==4||!(width>0&&height>0))return null;
 const [a,b,c,d]=points,dx1=b.x-c.x,dx2=d.x-c.x,dx3=a.x-b.x+c.x-d.x,dy1=b.y-c.y,dy2=d.y-c.y,dy3=a.y-b.y+c.y-d.y;
 const det=dx1*dy2-dx2*dy1;if(Math.abs(det)<1e-8)return null;
 const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det;
 const m=[(b.x-a.x+g*b.x)/width,(b.y-a.y+g*b.y)/width,0,g/width,(d.x-a.x+h*d.x)/height,(d.y-a.y+h*d.y)/height,0,h/height,0,0,1,0,a.x,a.y,0,1];
 return m.every(Number.isFinite)?'matrix3d('+m.join(',')+')':null;
}
export function canUseScreen(room,player){
 return !!room&&Math.hypot(player.x-room.terminal.x,player.z-room.terminal.z)<=2.1;
}

// The projection must stay readable. Short landscape viewports use the same
// in-game module host as portrait, without changing the player's location.
export function canProjectTerminal(width,height,viewportHeight){
 return Number.isFinite(width)&&Number.isFinite(height)&&Number.isFinite(viewportHeight)&&width>=480&&height>=280&&viewportHeight>=500;
}
