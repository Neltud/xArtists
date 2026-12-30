import {campaign,controls,ringInput,instruments,stages} from './story.js'
const canvas=document.getElementById('view'),ctx=canvas.getContext('2d')
let storage;try{storage=localStorage}catch{}
const state=campaign(storage)
const sites=[-2,3,-3,2,0].map((x,i)=>({x,z:12+i*24}))
let x=0,z=0,yaw=0,last=0,drag=null
const aim=()=>{const p=sites[Math.min(4,Math.max(0,state.i))];yaw=Math.atan2(p.x-x,p.z-z)}
function resume(){x=0;z=state.i>0?sites[Math.min(4,state.i)].z-10:0;aim()}
resume()
const update=controls(state,document.body,i=>i===-1?resume():aim())
const keys=new Set(),holds=new Map()
const moveKeys={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d',z:'w',q:'a',w:'w',a:'a',s:'s',d:'d'}
window.onkeydown=e=>{const k=moveKeys[e.key];if(k){keys.add(k);e.preventDefault()}}
window.onkeyup=e=>keys.delete(moveKeys[e.key])
window.onblur=()=>{keys.clear();holds.clear();drag=null}
for(const button of document.querySelectorAll('[data-key]')){
 button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);holds.set(e.pointerId,button.dataset.key)}
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>holds.delete(e.pointerId)
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX}
canvas.onpointermove=e=>{if(drag!==null){yaw-=(e.clientX-drag)*.006;drag=e.clientX}}
canvas.onlostpointercapture=()=>drag=null
let hits=[]
ringInput(canvas,state,()=>hits)
const faces=[]
const shade=(c,k)=>c.map(v=>v*k)
const m={
 quad(a,b,c,d,col){faces.push([[a,b,c,d],col])},
 box(x,y,z,w,h,d,c){
 const r=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*w/2,y,z+j*d/2]),t=r.map(([a,b,d])=>[a,b+h,d])
 for(let i=0;i<4;i++){let j=(i+1)%4;this.quad(r[i],r[j],t[j],t[i],shade(c,[.84,.6,.7,.98][i]))}
 this.quad(...t,c)
 },
 prism(x,y,z,r,h,c,n=8,t=r){
 let pt=(i,r,Y)=>[x+r*Math.cos(i*6.283185/n),Y,z+r*Math.sin(i*6.283185/n)]
 for(let i=0;i<n;i++)this.quad(pt(i,r,y),pt(i+1,r,y),pt(i+1,t,y+h),pt(i,t,y+h),shade(c,.77+.22*Math.cos(i*6.283185/n)))
 }}
const rock=[.47,.38,.48],pale=[.81,.67,.5],gold=[1,.72,.35],night=[.18,.21,.33],ice=[.37,.91,1]
for(let j=-5;j<67;j++){
 m.box(0,-.32,j*2,11,.3,1.98,shade(night,j%2?.91:1))
 for(const side of [-1,1]){
  m.box(5.3*side,0,j*2,.1,.04,1.9,gold)
  if(j%3===0){m.prism(5.5*side,0,j*2,.31,.76,rock,6,.22);m.prism(5.5*side,.76,j*2,.2,.4,ice,6,.01)}
  if(j%4===0)m.prism(side*(23+4*Math.sin(j)),-5,j*2,11,14+10*Math.cos(j*.81+side),rock,6,.4)
 }
}
sites.forEach((p,i)=>{
 for(const side of [-1,1]){
  const X=side*9,Z=p.z
  for(let j=-2;j<=2;j++){
   const h=4+Math.cos(j*2.7)*1.6
   if(i===0)m.prism(X,-1,Z+j*3,1.45,h+1,rock,6,.87)
   if(i===1){m.box(X,0,Z+j*4,2,9,1,pale);m.box(X,8,Z+j*4,2.4,1.3,4,rock);m.box(X,5,Z+j*4,2.4,.28,4,gold)}
   if(i===2&&j===0)m.prism(side*15,0,Z,12,17,pale,4,.02)
   if(i===3)for(let k=0;k<4;k++)m.box(X+side*k*.53,k*1.27,Z+j*3.1,3,1.24,3,rock)
   if(i===4){m.prism(X,-1,Z+j*5,4,h*2,night,7,1);m.prism(X,h*2-1,Z+j*5,1,1.7,pale,7,.01)}
  }
  m.prism(side*4.6,0,Z+1,.6,5,rock,8,.35);m.prism(side*4.6,5,Z+1,.48,1.5,gold,6,.02)
 }
})
const permanent=faces.length
function draw(now){
 const dt=Math.min(.05,(now-last)/1000);last=now
 const down=k=>Number(keys.has(k)||[...holds.values()].includes(k))
 const f=down('w')-down('s'),r=down('d')-down('a'),speed=dt*6/Math.max(1,Math.hypot(f,r)),c=Math.cos(yaw),s=Math.sin(yaw)
 x=Math.max(-4.75,Math.min(4.75,x+speed*(s*f+c*r)));z=Math.max(-3,Math.min(111,z+speed*(c*f-s*r)))
 const p=sites[Math.max(0,Math.min(4,state.i))],dist=Math.hypot(p.x-x,p.z-z)
 update(state.i===5?0:dist,true,'Suis le faisceau')
 const delta=Math.atan2(Math.sin(Math.atan2(p.x-x,p.z-z)-yaw),Math.cos(Math.atan2(p.x-x,p.z-z)-yaw))
 document.getElementById('help').textContent=state.i<0?'Ta sœur a disparu. Suis sa lumière.':state.end?'Fin · La Vingt-Cinquième Lumière':dist<=5.5?'Touche les anneaux · 4 pour valider':(Math.abs(delta)>.38?(delta<0?'←':'→')+' GPS pour viser le sceau':'↑ Avancer · Glisser pour regarder')
 const ratio=Math.min(devicePixelRatio||1,1.6),W=Math.round(canvas.clientWidth*ratio),H=Math.round(canvas.clientHeight*ratio)
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const focal=Math.min(W*.87,H*.94),mid=H*.52
 hits=dist>5.5?[]:[-1,0,1].map((j,k)=>{
  const u=p.x+j*1.12-x,v=p.z-z,d=u*s+v*c
  return d<.15?null:{x:(W/2+(u*c-v*s)*focal/d)/ratio,y:(mid+(.1-.05*Math.sin(now/500+k))*focal/d)/ratio,radius:.49*focal/d/ratio}
 })
 const sky=ctx.createLinearGradient(0,0,0,H);['#161731','#554477','#ffb776','#47334d','#111627'].forEach((v,i)=>sky.addColorStop(i/4,v))
 ctx.fillStyle=sky;ctx.fillRect(0,0,W,H)
 ctx.fillStyle='#ffdfae';ctx.beginPath();ctx.arc(W*.7,H*.34,H*.069,0,7);ctx.fill()
 faces.length=permanent
 instruments(m,p,state,now/1000,c=>c)
 const queue=[]
 for(const [verts,col] of faces){
  const pts=verts.map(([a,b,d])=>[(a-x)*c-(d-z)*s,b-1.72,(a-x)*s+(d-z)*c])
  if(pts.every(v=>v[2]<.15)||pts.every(v=>v[2]>57))continue
  const clipped=[]
  for(let i=0;i<4;i++){
   const a=pts[i],b=pts[(i+1)%4]
   if(a[2]>=.15)clipped.push(a)
   if((a[2]>=.15)!==(b[2]>=.15)){let k=(.15-a[2])/(b[2]-a[2]);clipped.push([a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1]),.15])}
  }
  const screen=clipped.map(([u,v,d])=>[W/2+u*focal/d,mid-v*focal/d])
  if(screen.every(a=>a[0]<0)||screen.every(a=>a[0]>W))continue
  queue.push([clipped.reduce((sum,v)=>sum+v[2],0)/clipped.length,screen,col])
 }
 queue.sort((a,b)=>b[0]-a[0])
 for(const [d,screen,col] of queue){
  const fog=Math.min(.94,Math.max(0,(d-7)/51))
  ctx.fillStyle='rgb('+col.map((v,j)=>Math.round(v*255*(1-fog)+[207,151,143][j]*fog)).join(',')+')'
  ctx.beginPath();for(const [a,b] of screen)ctx.lineTo(a,b);ctx.closePath();ctx.fill()
 }
 requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
