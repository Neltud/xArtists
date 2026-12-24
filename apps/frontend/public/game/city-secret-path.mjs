// Le Chemin secret · original drawing 03/05/2019, Nelson Tuduri.
// A new local pedestrian landscape inspired by the uploaded landscape, not a
// claimed recreation of a real geographic location. Date is UTC + session
// snapshot, not an account, reward or blockchain action.
export const SECRET_PATH_EPOCH='2026-12-24';
export const SECRET_PATH_SEGMENTS=10,SECRET_PATH_STEP=8,SECRET_PATH_HALF_WIDTH=2.3;
const START_X=-258,END_X=START_X-SECRET_PATH_SEGMENTS*SECRET_PATH_STEP;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function secretPathCenter(x){
 const t=clamp((START_X-x)/(START_X-END_X),0,1);
 return -96.1-1.6*t*t;
}
export const secretPathSite=Object.freeze({id:'secret-path',name:'Le Chemin secret',openAir:true,door:Object.freeze({x:START_X+2,z:secretPathCenter(START_X)}),yaw:Math.PI/2,
 startX:START_X,endX:END_X,rect:Object.freeze([END_X,-105.6,START_X+2,-84.4]),image:'./art/secret-path-2019.jpg',
 source:'Nelson Tuduri · dessin original du 03/05/2019',sourceSha256:'bb07e0b77e2c9f095f5d9bc25f9bc461d9465a15880d9554599b5d58f59d5903'});
export function secretPathDay(date=new Date()){
 const n=date instanceof Date?date.getTime():typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)?Date.parse(date+'T00:00:00Z'):NaN;
 const base=Date.parse(SECRET_PATH_EPOCH+'T00:00:00Z');
 if(!Number.isFinite(n)||typeof date==='string'&&new Date(n).toISOString().slice(0,10)!==date)return Object.freeze({date:SECRET_PATH_EPOCH,open:1,endX:START_X-SECRET_PATH_STEP});
 const day=Math.floor((n-base)/86400000),open=clamp(day+1,1,SECRET_PATH_SEGMENTS);
 return Object.freeze({date:new Date(n).toISOString().slice(0,10),open,endX:START_X-open*SECRET_PATH_STEP});
}
// One stable date snapshot shared by visual scenery, movement and GPS for this
// loaded game. Reload the following UTC day to reveal the next section.
export const secretPathSession=secretPathDay();
export function secretPathFixtures(state=secretPathSession){
 const fixtures=[];
 for(let i=0;i<=state.open;i++){const x=START_X-i*SECRET_PATH_STEP;fixtures.push({kind:'pole',x,z:secretPathCenter(x)+3.6,r:.28,index:i})}
 for(let i=0;i<state.open;i++){const x=START_X-i*SECRET_PATH_STEP-2.5;fixtures.push({kind:'tree',x,z:secretPathCenter(x)-4.5,r:.36,index:i})}
 for(const side of [-1,1])fixtures.push({kind:'bollard',x:START_X+.6,z:secretPathCenter(START_X)+side*1.35,r:.18});
 return fixtures;
}
// The daily reservation includes the whole authored territory (fields and
// hedges as well as lane), not the surrounding old public world.
export function secretPathClosedRect(state=secretPathSession){
 const [x0,z0,,z1]=secretPathSite.rect;
 return state.open<SECRET_PATH_SEGMENTS?[x0,z0,state.endX,z1]:null;
}
const sessionFixtures=secretPathFixtures(secretPathSession),sessionClosed=secretPathClosedRect(secretPathSession);
export function secretPathBlocked(x,z,r=0,{state=secretPathSession,vehicle=false}={}){
 const [x0,z0,x1,z1]=secretPathSite.rect;
 if(x<x0-r-.4||x>x1+r+.4||z<z0-r-.4||z>z1+r+.4)return false;
 // Cars cannot use the new pedestrian path; all earlier public roads and
 // parcels are outside this rectangle. Fenced future segments are rough soil.
 if(vehicle&&x>x0-r&&x<x1+r&&z>z0-r&&z<z1+r)return true;
 const closed=state===secretPathSession?sessionClosed:secretPathClosedRect(state);
 if(closed&&x>=closed[0]-r&&x<=closed[2]+r&&z>=closed[1]-r&&z<=closed[3]+r)return true;
 return (state===secretPathSession?sessionFixtures:secretPathFixtures(state)).some(q=>Math.hypot(x-q.x,z-q.z)<q.r+r);
}
export function secretPathNear(p,state=secretPathSession){
 return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=state.endX-.05&&p.x<=START_X+4&&Math.abs(p.z-secretPathCenter(p.x))<4.2;
}
export function secretPathCartelNear(p){return !!p&&Math.hypot(p.x-secretPathSite.door.x,p.z-secretPathSite.door.z)<2.4}
export function secretPathFrontierNear(p,state=secretPathSession){return secretPathNear(p,state)&&Math.abs(p.x-state.endX)<1.9}
export function secretPathFraming(p,yaw,state=secretPathSession,aspect=1.6){
 if(!secretPathNear(p,state)||!Number.isFinite(yaw))return null;
 const alignment=Math.max(0,Math.sin(yaw)),blend=alignment**4;
 const a=Number.isFinite(aspect)&&aspect>0?aspect:1.6;
 // Keep the drawing's concentrated perspective even in an ultra-wide HUD.
 const fov=Math.min(Math.PI/2.75,2*Math.atan(Math.tan(Math.PI*44/180)/a));
 return {blend,eye:[p.x+3.2,2.48,p.z+.22],center:[p.x-22,2.30,secretPathCenter(p.x-22)-.9],fov};
}
