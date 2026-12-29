import {ORTHO_RECORDS} from './photo-constants.mjs';
export const mercator=(lon,lat)=>[6378137*lon*Math.PI/180,6378137*Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))];
// Actual survey points and orthophoto share exact EPSG:3857 bounds. v=0 south.
// Never infer individual trees, monuments or walking accessibility from pixels.
export function makeOrthoUV(source,tile,record){
 if(!record||source.grid.extent_m!==record.actualGroundExtentMetres||!Array.isArray(record.bboxEPSG3857)||record.bboxEPSG3857.length!==4)throw Error('photo scope mismatch');
 const {n,step_m:step,extent_m:extent}=source.grid,h=extent/2,by=new Map(source.points.map(p=>[p.i+':'+p.j,p]));
 const [xmin,ymin,xmax,ymax]=record.bboxEPSG3857;if(![xmin,ymin,xmax,ymax].every(Number.isFinite)||xmax<=xmin||ymax<=ymin)throw Error('invalid photo bounds');
 return p=>{const {east,south}=tile.toLocal(p.x,p.z);const i=Math.round((east+h)/step),j=Math.round((h-south)/step),q=by.get(i+':'+j);if(!q||Math.abs(east-(i*step-h))>1e-4||Math.abs(-south-(j*step-h))>1e-4)throw Error('photo UV expects survey vertex');const [x,y]=mercator(q.lon,q.lat);const u=(x-xmin)/(xmax-xmin),v=(y-ymin)/(ymax-ymin);if(u<-.00001||v<-.00001||u>1.00001||v>1.00001)throw Error('photo bounds mismatch');return [Math.max(0,Math.min(1,u)),Math.max(0,Math.min(1,v))]};
}
export async function fetchOrtho(site,mobile,{request=fetch,digest=buf=>crypto.subtle.digest('SHA-256',buf)}={}){
 const record=ORTHO_RECORDS[site],file=record?.images.find(x=>x.dimensions[0]===(mobile?512:1024));if(!file)throw Error('photo absent');
 const r=await request('./'+file.file,{credentials:'same-origin'});if(!r.ok)throw Error('photo HTTP');
 const buffer=await r.arrayBuffer();if(buffer.byteLength!==file.bytes)throw Error('photo length');const bytes=new Uint8Array(await digest(buffer)),sha=[...bytes].map(x=>x.toString(16).padStart(2,'0')).join('');if(sha!==file.sha256)throw Error('photo hash');
 return {record,file,buffer};
}
export function surveyCue(player,yaw,goal){
 if(![player?.x,player?.z,yaw,goal?.x,goal?.z].every(Number.isFinite))return null;
 const dx=goal.x-player.x,dz=goal.z-player.z,meters=Math.hypot(dx,dz),angle=Math.atan2(-dx,-dz)-yaw;
 const relative=Math.atan2(Math.sin(angle),Math.cos(angle));
 return {meters,turnDegrees:-relative*180/Math.PI,arrived:meters<1.5};
}
