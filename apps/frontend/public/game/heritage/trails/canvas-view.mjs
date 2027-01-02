// Project the same world coordinates as the GPU scene. Clip faces against
// the near plane before perspective division, including at the player's feet.
export function clipNear(points,near=.08){
 const result=[];
 let a=points.at(-1);
 for(const b of points){
  if((a[2]<near)!==(b[2]<near)){
   const t=(near-a[2])/(b[2]-a[2]);
   result.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),near]);
  }
  if(b[2]>=near)result.push(b);
  a=b;
 }
 return result;
}

function tint(color,factor){
 return 'rgb('+[16,8,0].map(n=>Math.round(((color>>n)&255)*factor)).join(',')+')';
}

export function canvasView(ctx,layout,andes){
 const faces=[];
 function face(points,fill,group,edge=false,wall=false){
  const [[x,,z],[bx,,bz]]=points;
  const nx=wall?bz-z:0,nz=wall?x-bx:0;
  // No camera in the walkable plaza can see the outer faces of the perimeter.
  if(wall&&Math.abs(nx)*14+Math.abs(nz)*18<=nx*x+nz*z)return;
  faces.push({points,fill,group,edge,nx,nz,x,z});
 }
 function box([x,y,z,w,h,d,c,rot=0],i){
  const co=Math.cos(rot),si=Math.sin(rot);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>
   [x+(co*u*w+si*v*d)/2,y-h/2,z+(co*v*d-si*u*w)/2]);
  const top=corners.map(([a,b,c])=>[a,b+h,c]);
  const grade=.86+((i*37)%17)*.01;
  if(y+h/2<1.68)face(top,tint(c,grade*1.14),y<0?1:3,true);
  if(y<0)return;
  for(let k=0;k<4;k++){
   const j=(k+1)%4;
   face([corners[k],corners[j],top[j],top[k]],tint(c,grade*[.65,.72,1,.88][k]),3,true,true);
  }
 }
 layout.masonry.forEach(box);
 layout.trunks.forEach(box);
 for(const [x,y,z,w,h] of layout.peaks){
  const a=Math.atan2(z,x),dx=Math.sin(a)*w,dz=-Math.cos(a)*w;
  const summit=[x,h*.62,z];
  face([[x-dx,y,z-dz],summit,[x,y,z]],andes?'#7b9391':'#c49673',0);
  face([[x,y,z],summit,[x+dx,y,z+dz]],andes?'#647f82':'#aa795b',0);
 }
 for(const [x,y,z,w,h,d,c] of layout.leaves){
  const p=[[x-w,y,z],[x,y,z+d],[x+w,y,z],[x,y,z-d]];
  for(let i=0;i<4;i++)face([p[i],[x,y+h,z],p[(i+1)%4],[x,y-h,z]],tint(c,1.3-.14*i),3);
 }
 for(const [x,y,z,w,h,d,c,rot] of layout.plants){
  face([[x-w,0,z],[x+w,0,z],[x+.28*Math.cos(rot),h,z-.28*Math.sin(rot)]],tint(c,1.2),2);
 }
 layout.grass.forEach(([x,y,z,w,h,d,c],i)=>{
  if(i%3===0)face([[x-w,0,z],[x+w,0,z+d],[x+.07,y+h,z]],tint(c,.72+(i%7)*.06),2);
 });
 return function draw(pos,yaw,pitch,target){
  const {width:w,height:h}=ctx.canvas,f=h/(2*Math.tan(34*Math.PI/180));
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const horizon=h/2+f*sp/cp;
  const sky=ctx.createLinearGradient(0,horizon-h,0,horizon);
  sky.addColorStop(0,andes?'#174b7a':'#497a97');
  sky.addColorStop(1,andes?'#d8edf0':'#ffdfaa');
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  const ground=ctx.createLinearGradient(0,horizon,0,horizon+h*.65);
  ground.addColorStop(0,andes?'#b8b279':'#d7ad79');
  ground.addColorStop(1,andes?'#717c45':'#b67c4e');
  ctx.fillStyle=ground;ctx.fillRect(0,horizon,w,Math.max(0,h-horizon));
  function camera([x,y,z]){
   x-=pos.x;z-=pos.z;y-=1.68;
   const depth=-sy*x-cy*z;
   return [cy*x-sy*z,cp*y-sp*depth,cp*depth+sp*y];
  }
  const visible=[];
  for(const item of faces){
   if(item.nx*(pos.x-item.x)+item.nz*(pos.z-item.z)<0)continue;
   const points=item.points.map(camera);
   if(points.every(p=>p[2]<.08)||points.every(p=>p[0]*f>p[2]*w/2)||
      points.every(p=>p[0]*f< -p[2]*w/2))continue;
   const poly=points.every(p=>p[2]>=.08)?points:clipNear(points);
   if(poly.length<3)continue;
   const depth=poly.reduce((sum,p)=>sum+p[2],0)/poly.length;
   visible.push({item,poly,depth});
  }
  visible.sort((a,b)=>a.item.group-b.item.group||b.depth-a.depth);
  ctx.strokeStyle='#30201666';ctx.lineWidth=.85;
  for(const {item,poly} of visible){
   ctx.beginPath();
   for(const [x,y,z] of poly)ctx.lineTo(w/2+x*f/z,h/2-y*f/z);
   ctx.closePath();ctx.fillStyle=item.fill;ctx.fill();
   if(item.edge)ctx.stroke();
  }
  if(!target)return;
  const [x,y,z]=camera([target[0],1.8,target[1]]);
  if(z<.1)return;
  const r=.74*f/z;
  ctx.save();ctx.translate(w/2+x*f/z,h/2-y*f/z);
  ctx.strokeStyle='#ffdf74';ctx.lineWidth=Math.max(2,r*.07);
  ctx.shadowColor='#ffad13';ctx.shadowBlur=14;
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
  ctx.rotate(Math.PI/4);ctx.fillStyle='#ffdb62';ctx.fillRect(-r*.34,-r*.34,r*.68,r*.68);
  ctx.restore();
 };
}
