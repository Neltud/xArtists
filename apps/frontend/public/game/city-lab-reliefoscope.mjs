// LUMEN-01: an original virtual cultural observation bench. It is not a
// fabricated instrument, calibrated optical device, physical RWA or NFT.
import {materialColor} from './city-luxury.mjs';
export const LAB_RELIEFOSCOPE='lab-reliefoscope',LAB_RELIEFOSCOPE_STATION='lab:wing:2';
export const labLightPresets=Object.freeze([
 Object.freeze({name:'Lumière frontale',direction:Object.freeze([.44,.58,.69]),lamp:[.05,1.97,.55],hint:'Les faces exposées sont éclairées ensemble.'}),
 Object.freeze({name:'Lumière rasante',direction:Object.freeze([.99,.11,0]),lamp:[.88,1.68,.04],hint:'Les reliefs et les bords ressortent davantage.'}),
 Object.freeze({name:'Lumière latérale',direction:Object.freeze([-.60,.33,-.73]),lamp:[-.65,1.76,-.42],hint:'Observe les contrastes et les surfaces opposées.'})
]);
export const labObjectState=()=>({step:0,light:0});
function valid(s){return {step:Number.isInteger(s?.step)&&s.step>=0&&s.step<8?s.step:0,light:Number.isInteger(s?.light)&&s.light>=0&&s.light<labLightPresets.length?s.light:0}}
export function moveLabObject(state,action){
 const s=valid(state);
 if(action==='turn')return {...s,step:(s.step+1)%8};
 if(action==='light')return {...s,light:(s.light+1)%labLightPresets.length};
 return s;
}
export function labObjectReading(state){const s=valid(state),l=labLightPresets[s.light];return {angle:s.step*45,name:l.name,hint:l.hint,direction:l.direction};}
export function labReliefoscopeRoom(room){
 if(room?.id!=='lab'||room.zone!=='wing'||room.objects?.[2]?.kind!=='scanner')return room;
 const scanner=room.objects[2];
 // Retain exactly the existing station ID, room footprint, paths and other
 // stations. The new bench fits inside the original scanner's collision slot.
 const object={...scanner,kind:LAB_RELIEFOSCOPE,w:2.30,d:1.75,h:2.15};
 return {...room,title:'Atelier expérimental · LUMEN-01',desk:'Atelier des reliefs et de la lumière',objects:[...room.objects.slice(0,2),object],
  stationLabels:[room.stationLabels?.[0],room.stationLabels?.[1],'LUMEN-01 · Reliefoscope'],
  labReliefoscope:true};
}
const TAU=Math.PI*2,C=Object.freeze({
 graphite:materialColor([.105,.13,.16],'metal'),bronze:materialColor([.71,.47,.23],'metal'),
 satin:materialColor([.33,.39,.45],'metal'),walnut:materialColor([.26,.15,.09],'wood'),
 ivory:materialColor([.87,.82,.72],'marble'),blue:materialColor([.20,.46,.62],'metal'),
 dark:materialColor([.045,.065,.09],'metal'),light:materialColor([1,.88,.66],'light'),
 green:materialColor([.46,.69,.65],'glass'),stone:materialColor([.44,.41,.38],'stone')
});
const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function appendLabReliefoscope(m,o,state=labObjectState()){
 if(o?.kind!==LAB_RELIEFOSCOPE)return false;
 const s=valid(state),{x,z}=o,angle=s.step*TAU/8,offset=p=>[x+p[0],p[1],z+p[2]],start=m.p.length;
 const triangle=(a,b,c,color)=>m.tri(offset(a),offset(b),offset(c),color);
 const quad=(a,b,c,d,color)=>{triangle(a,b,c,color);triangle(a,c,d,color)};
 // Bevelled quadrangular table elements; six surfaces are present, including
 // the underside, for genuine all-angle inspection.
 function block(cx,y,cz,w,h,d,color,bevel=.025){
  const hw=w/2,hd=d/2,b=Math.min(bevel,hw*.35,hd*.35,h*.35),outline=(r,H)=>[
   [cx-hw+r,H,cz-hd],[cx+hw-r,H,cz-hd],[cx+hw,H,cz-hd+r],[cx+hw,H,cz+hd-r],
   [cx+hw-r,H,cz+hd],[cx-hw+r,H,cz+hd],[cx-hw,H,cz+hd-r],[cx-hw,H,cz-hd+r]];
  const rows=[outline(b,y),outline(b,y+h)];
  for(let i=0;i<8;i++){const j=(i+1)%8;quad(rows[0][i],rows[0][j],rows[1][j],rows[1][i],color);triangle([cx,y,cz],rows[0][j],rows[0][i],color);triangle([cx,y+h,cz],rows[1][i],rows[1][j],color);}
 }
 // Curved closed cylindrical/revolved surfaces, with analytic smooth
 // normal sampling. Ring geometry is deterministic and independent of time.
 function lathe(cx,cz,rows,color,n=32,rotate=0){
  const from=m.p.length,normals=[],P=(r,a,y)=>[cx+r*Math.cos(a+rotate),y,cz+r*Math.sin(a+rotate)],N=(a,dr,dy)=>unit([dy*Math.cos(a+rotate),-dr,dy*Math.sin(a+rotate)]);
  const emit=(a,b,c,na,nb,nc)=>{triangle(a,b,c,color);normals.push(...na,...nb,...nc)};
  for(let j=0;j<rows.length-1;j++){
   const [r,y]=rows[j],[rr,yy]=rows[j+1],dr=rr-r,dy=yy-y;
   for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n,A=P(r,a,y),B=P(r,b,y),D=P(rr,a,yy),E=P(rr,b,yy),na=N(a,dr,dy),nb=N(b,dr,dy);emit(A,B,E,na,nb,nb);emit(A,E,D,na,nb,na)}
  }
  for(const [row,sgn] of [[rows[0],-1],[rows.at(-1),1]])for(let i=0;i<n;i++){const [r,y]=row,a=i*TAU/n,b=(i+1)*TAU/n,na=[0,sgn,0];emit([cx,y,cz],P(r,sgn>0?a:b,y),P(r,sgn>0?b:a,y),na,na,na)}
  (m.normalOverrides??=[]).push({start:from,normals:Float32Array.from(normals)});
 }
 function tube(path,r,color,n=10){
  const from=m.p.length,normals=[],sections=path.map((p,i)=>{const t=unit(sub(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)])),axis=Math.abs(t[2])<.9?[0,0,1]:[0,1,0],u=unit(cross(t,axis)),v=unit(cross(t,u));return {p,u,v}});
  const ring=(j,i)=>{const q=sections[j],a=i*TAU/n,normal=q.u.map((v,k)=>v*Math.cos(a)+q.v[k]*Math.sin(a));return [q.p.map((v,k)=>v+r*normal[k]),normal]},emit=(a,b,c,na,nb,nc)=>{triangle(a,b,c,color);normals.push(...na,...nb,...nc)};
  for(let j=0;j<sections.length-1;j++)for(let i=0;i<n;i++){const [a,na]=ring(j,i),[b,nb]=ring(j,i+1),[c,nc]=ring(j+1,i+1),[d,nd]=ring(j+1,i);emit(a,b,c,na,nb,nc);emit(a,c,d,na,nc,nd)}
  for(const [j,sign] of [[0,-1],[path.length-1,1]]){const normal=unit(sub(path[j],path[j-sign]));for(let i=0;i<n;i++){const [a]=ring(j,i),[b]=ring(j,i+1);emit(path[j],sign<0?b:a,sign<0?a:b,normal,normal,normal)}}
  (m.normalOverrides??=[]).push({start:from,normals:Float32Array.from(normals)});
 }
 // Atelier bench: four taper-like cabinets, fine metal rails, dovetail
 // accents, wood surface, inset drawers and low-cross bracing.
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const cx=sx*.91,cz=sz*.60;block(cx,.035,cz,.17,.86,.17,C.graphite);
  block(cx,0,cz,.23,.06,.24,C.bronze);block(cx,.79,cz,.21,.10,.21,C.satin);
 }
 block(0,.15,-.59,1.86,.10,.12,C.graphite);
 for(const sx of [-1,1])block(sx*.91,.15,0,.12,.10,1.16,C.graphite);
 block(0,.86,0,2.18,.10,1.49,C.graphite);block(0,.955,0,2.22,.065,1.53,C.walnut,.032);
 block(0,1.012,0,2.10,.025,1.40,C.bronze,.012);
 block(0,.60,-.33,1.40,.23,.60,C.graphite);
 for(const sx of [-1,1]){block(sx*.35,.64,-.015,.64,.15,.06,C.satin);block(sx*.35,.70,.025,.21,.026,.05,C.bronze,.008);}
 // Precision turntable: inset bearing, graduated rim and tactile handles.
 const cx=-.27,cz=.04;
 lathe(cx,cz,[[.43,1.038],[.45,1.06],[.45,1.10],[.41,1.14]],C.graphite,40);
 lathe(cx,cz,[[.412,1.14],[.426,1.15],[.426,1.18],[.398,1.19]],C.bronze,40);
 lathe(cx,cz,[[.384,1.19],[.393,1.20],[.388,1.218]],C.satin,40);
 for(let i=0;i<24;i++){const a=i*TAU/24,rr=.414,off=.021;
  tube([[cx+(rr-off)*Math.cos(a),1.186,cz+(rr-off)*Math.sin(a)],[cx+(rr+.009)*Math.cos(a),1.186,cz+(rr+.009)*Math.sin(a)]],i%3===0?.008:.0045,C.ivory,5);
 }
 const gripA=angle+.52;for(let i=0;i<2;i++){const a=gripA+i*Math.PI;lathe(cx+.418*Math.cos(a),cz+.418*Math.sin(a),[[.027,1.18],[.04,1.19],[.038,1.245]],C.dark,12);}
 // The specimen is a new three-dimensional abstract relief: an asymmetric
 // rising core plus curved bronze fins, all anchored to the rotating platter.
 const rotate=(a,b)=>[cx+a*Math.cos(angle)-b*Math.sin(angle),cz+a*Math.sin(angle)+b*Math.cos(angle)];
 function local(p){const [X,Z]=rotate(p[0],p[2]);return [X,p[1],Z]}
 lathe(cx,cz,[[.234,1.218],[.247,1.235],[.247,1.270],[.209,1.288]],C.stone,36,angle);
 // Ivory core uses an intentionally irregular closed section and continuous
 // curved silhouette; no flat art projection or external texture.
 const levels=27,n=36,from=m.p.length,normals=[];
 function core(t,u){const a=u*TAU,y=1.285+t*.548,r=(.15+.032*Math.sin(Math.PI*t)-.08*t)*(1+.12*Math.sin(a*3+2.6*t));return local([.02*Math.sin(t*2.7)+r*Math.cos(a),y,r*Math.sin(a)*(.72+.21*t)]);}
 function normal(t,u){const du=sub(core(t,(u+.0002)%1),core(t,(u-.0002+1)%1)),dt=sub(core(Math.min(1,t+.0002),u),core(Math.max(0,t-.0002),u));return unit(cross(dt,du))}
 const emit=(a,b,c,na,nb,nc)=>{triangle(a,b,c,C.ivory);normals.push(...na,...nb,...nc)};
 for(let j=0;j<levels;j++)for(let i=0;i<n;i++){const t=j/levels,T=(j+1)/levels,u=i/n,U=(i+1)%n,A=core(t,u),B=core(t,U),D=core(T,u),E=core(T,U),na=normal(t,u),nb=normal(t,U),nd=normal(T,u),ne=normal(T,U);emit(A,B,E,na,nb,ne);emit(A,E,D,na,ne,nd)}
 for(const [t,sy] of [[0,-1],[1,1]])for(let i=0;i<n;i++)emit(local([.02*Math.sin(t*2.7),1.285+t*.548,0]),core(t,i/n),core(t,(i+1)/n),[0,sy,0],[0,sy,0],[0,sy,0]);
 (m.normalOverrides??=[]).push({start:from,normals:Float32Array.from(normals)});
 for(let k=0;k<3;k++){
  const path=Array.from({length:29},(_,i)=>{const t=i/28,a=k*TAU/3+.30+t*2.4,r=.156+.045*Math.sin(Math.PI*t)-.074*t+(.015*k)*(1-t);return local([.02*Math.sin(t*2.7)+r*Math.cos(a),1.30+t*.51,r*Math.sin(a)*(.76+.18*t)])});
  tube(path,k===1?.022:.027,k===1?C.blue:C.bronze,10);
 }
 // Adjustable study lamp is a symbolic device, not a measured instrument.
 // Its physical-looking articulated arm and optical head move with each
 // preset. The inspection shader uses the same authored light direction.
 lathe(.80,.12,[[.15,1.04],[.18,1.055],[.18,1.095],[.13,1.13]],C.graphite,28);
 const lamp=labLightPresets[s.light].lamp,elbow=[[.80,1.68,.20],[.85,1.56,-.11],[.38,2.00,-.53]][s.light];
 tube([[.80,1.13,.12],[.80,1.37,.12],elbow,lamp],.034,C.satin,14);
 lathe(.80,.12,[[.095,1.13],[.10,1.15],[.088,1.18]],C.bronze,16);
 const aim=unit(sub([cx,1.55,cz],lamp)),end=lamp.map((v,i)=>v+aim[i]*.15),back=lamp.map((v,i)=>v-aim[i]*.10);
 tube([back,lamp,end],.082,C.graphite,24);tube([end,end.map((v,i)=>v+aim[i]*.024)],.067,C.light,24);
 block(.80,1.038,-.32,.30,.045,.30,C.dark,.018);
 for(let i=0;i<3;i++)lathe(.72+i*.08,-.32,[[.019,1.083],[.023,1.09],[.023,1.113]],i===s.light?C.light:C.green,12);
 return m.p.length>start;
}
