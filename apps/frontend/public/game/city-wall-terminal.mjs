import {artWallFrames} from './city-art-wall.mjs';
// Service display integrated against an actual authored wall segment.
// Same measured mount drives mesh, collision, activation and projected service.
const formActive=r=>!r.retail&&r.form;
const formContains=(f,x,z,r=0)=>!f||f.points.every((a,i)=>{const b=f.points[(i+1)%f.points.length],dx=b[0]-a[0],dz=b[1]-a[1];return dx*(z-a[1])-dz*(x-a[0])>=r*Math.hypot(dx,dz)-1e-8;});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(p,t,n,u,v)=>({x:p.x+t[0]*u+n[0]*v,z:p.z+t[1]*u+n[1]*v});
const furnishings=r=>[...(r.objects||[]),...(r.fixtures||[])];
function clear(r,p,radius=.55){
 return Math.abs(p.x)<=r.width/2-radius&&Math.abs(p.z)<=r.depth/2-radius&&formContains(formActive(r),p.x,p.z,radius)&&!furnishings(r).some(o=>Math.abs(p.x-o.x)<o.w/2+radius&&Math.abs(p.z-o.z)<o.d/2+radius);
}
function wallSegments(r){
 const f=formActive(r),x=r.width/2,z=r.depth/2;
 if(f){
  const seg=[];for(let i=0;i<f.points.length;i++){
   const a=f.points[i],b=f.points[(i+1)%f.points.length];
   if(i<f.rearEdges)seg.push({a,b,height:r.height,kind:'rear'});
   else if(i===f.rearEdges||i===f.points.length-1){
    const fraction=.43+(f.seed%7)*.035,back=a[1]<b[1]?a:b,front=back===a?b:a;
    const q=[back[0]+(front[0]-back[0])*fraction,back[1]+(front[1]-back[1])*fraction];
    seg.push({a:back===a?back:q,b:back===a?q:back,height:r.height*(.78+(f.seed%4)*.045),kind:'return'});
   }
  }return seg;
 }
 const seg=[{a:[-x,-z],b:[x,-z],height:r.height,kind:'rear'}];
 // Only rooms with verified full-height side walls qualify for side mounts.
 if(r.architecture&&!r.retail&&!r.libraryScene&&!r.archiveScene){
  seg.push({a:[x,-z],b:[x,z],height:r.height,kind:'side'},{a:[-x,z],b:[-x,-z],height:r.height,kind:'side'});
 }
 if(r.retail&&!r.mallScene){seg.push({a:[x,-z],b:[x,z],height:r.height,kind:'new-return'},{a:[-x,z],b:[-x,-z],height:r.height,kind:'new-return'});}
 return seg;
}
function reachable(r,p){
 const h=.55,key=(x,z)=>x+','+z,ix=Math.round(r.entry.x/h),iz=Math.round(r.entry.z/h),start={x:ix*h,z:iz*h};
 if(!clear(r,start))return false;
 const seen=new Set([key(ix,iz)]),queue=[[ix,iz]];
 for(let i=0;i<queue.length;i++){
  const [x,z]=queue[i],at={x:x*h,z:z*h};if(dist(at,p)<.65)return true;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const xx=x+dx,zz=z+dz,k=key(xx,zz);if(seen.has(k))continue;seen.add(k);
   if(clear(r,{x:xx*h,z:zz*h})&&clear(r,{x:(x+xx)*h/2,z:(z+zz)*h/2}))queue.push([xx,zz]);
  }
 }return false;
}
export function findWallTerminal(room){
 if(!room?.entry||!room.terminal||room.lunarScene||room.id==='recovery-clinic')return null;
 const candidates=[];
 for(const seg of wallSegments(room)){
  const dx=seg.b[0]-seg.a[0],dz=seg.b[1]-seg.a[1],L=Math.hypot(dx,dz);if(L<2.1)continue;
  const tangent=[dx/L,dz/L],normal=[-dz/L,dx/L];
  for(const width of [4.5,3.8,3.1,2.4,1.8]){
   if(L<width+.32)continue;
   for(let at=width/2+.16;at<=L-width/2-.16+.001;at+=.42){
    const mount={x:seg.a[0]+tangent[0]*at,z:seg.a[1]+tangent[1]*at};
    const face=point(mount,tangent,normal,0,.245),stand=point(face,tangent,normal,0,1.25);
    const height=width/2,low=Math.max(.88,(2.25-height/2)),top=low+height;
    if(top>seg.height-.27||!clear(room,stand,.68)||room.mallScene&&stand.z>=-11.6)continue;
    if([room.entry,room.exit,...(room.portals||[])].filter(Boolean).some(p=>dist(p,stand)<2.05||Math.abs((p.x-mount.x)*normal[0]+(p.z-mount.z)*normal[1])<2.1&&Math.abs((p.x-mount.x)*tangent[0]+(p.z-mount.z)*tangent[1])<width/2+1.3))continue;
    let good=true;
    const art=artWallFrames(room);
    for(let u=-width/2;u<=width/2+.02;u+=.30){
     const panel=point(mount,tangent,normal,u,.245);if(art.some(a=>Math.abs(panel.z-a.z)<.55&&Math.abs(panel.x-a.x)<a.w/2+.18)){good=false;break;}
     for(const v of [.38,.75,1.2,1.7]){const p=point(mount,tangent,normal,u,v);if(!clear(room,p,v===.38?.15:.34)){good=false;break}}
     if(!good)break;
    }
    if(!good)continue;
    const candidate={mount,face,stand,tangent,normal,width,height,low,top,kind:seg.kind};
    const safe=terminalCameraPose({...room,wallScreen:candidate},1.6).safe!==false;
    candidates.push({...candidate,score:width*4-(seg.kind==='rear'?0:seg.kind==='new-return'?9:2)-dist(stand,room.terminal)*.02+(safe?15:0)});
   }
  }
 }
 candidates.sort((a,b)=>b.score-a.score);
 return candidates.find(c=>reachable(room,c.stand))||null;
}
const wallCache=new Map();
export function withWallTerminal(room){
 // Layouts are deterministic and reused by room maps and continuous connectors.
 const k=JSON.stringify([room.id,room.zone,room.title,room.width,room.depth,room.height,room.architecture,room.retail,room.entry,room.portals,room.form?.points,room.objects,room.fixtures]);
 if(!wallCache.has(k))wallCache.set(k,findWallTerminal(room));
 const wallScreen=wallCache.get(k);return wallScreen?{...room,wallScreen,terminal:wallScreen.stand}:room;
}
export function addWallTerminal(m,room,light,trim,screen){
 const s=room.wallScreen;if(!s)return false;
 const at=(u,y,v)=>wallScreenPoint(s,u,y,v),w=s.width/2,h=s.height;
 const rect=(u0,u1,y0,y1,v,c)=>m.quad(at(u0,y0,v),at(u1,y0,v),at(u1,y1,v),at(u0,y1,v),c);
 if(s.kind==='new-return')rect(-w-.20,w+.20,.5,Math.min(room.height,s.top+.25),-.245,trim);
 rect(-w-.075,w+.075,s.low-.075,s.top+.075,.001,trim);
 rect(-w,w,s.low,s.top,.009,screen);
 // Narrow inset bronze/luminous lines, no freestanding supports.
 rect(-w-.05,w+.05,s.low-.055,s.low-.018,.015,light);
 rect(-w-.05,w+.05,s.top+.018,s.top+.055,.015,light);
 // Shallow frame returns reach wall attachment plane.
 for(const u of [-w-.075,w+.075])m.quad(at(u,s.low-.075,-.245),at(u,s.top+.075,-.245),at(u,s.top+.075,.001),at(u,s.low-.075,.001),trim);
 return true;
}
export function wallScreenPoint(s,u,y,depth=0){const p=point(s.face,s.tangent,s.normal,u,depth);return [p.x,y,p.z]}
export function wallScreenCorners(s){const w=s.width/2;return [wallScreenPoint(s,-w,s.top,.012),wallScreenPoint(s,w,s.top,.012),wallScreenPoint(s,w,s.low,.012),wallScreenPoint(s,-w,s.low,.012)]}
export function wallTerminalBlocked(room,x,z,r=.55){
 const s=room.wallScreen;if(!s)return Math.abs(x)<2.82+r&&Math.abs(z-(room.terminal.z-1.6))<.12+r;
 const dx=x-s.mount.x,dz=z-s.mount.z,u=dx*s.tangent[0]+dz*s.tangent[1],v=dx*s.normal[0]+dz*s.normal[1];
 return Math.abs(u)<s.width/2+.075+r&&v>-.025-r&&v<.27+r;
}
export function terminalCameraPose(room,aspect=1.6){
 const s=room.wallScreen;if(!s)return {center:[0,2.42,room.terminal.z-1.6],eye:[0,2.42,room.terminal.z+4.4]};
 const center=wallScreenPoint(s,0,(s.top+s.low)/2,.02),d=Math.max(1.7,s.width/(Math.max(.5,aspect)*1.02),s.height*1.03);
 // Fixed inspection camera is cropped to the authored clear envelope; use
 // accessible overlay if projection cannot fit instead of crossing a wall.
 const eye=wallScreenPoint(s,0,center[1],d);
 let safe=true;for(let v=1.0;v<=d;v+=.15){const at=point(s.face,s.tangent,s.normal,0,v);if(!clear(room,at,.25)){safe=false;break}}
 const at={x:eye[0],z:eye[2]};safe=safe&&clear(room,at,.25);
 return {center,eye,safe};
}
