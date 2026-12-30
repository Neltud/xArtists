// L'Astrolabe des Marées. Fixed northern skyline, no interactions or extra render pass.
export function addTideAstrolabe(m,bounds,material,compact=false){
 const X=56,Z=bounds.minZ-43, tau=2*Math.PI
 const stone=material([.78,.67,.53],'limestone'),basalt=material([.21,.23,.29],'stone')
 const brass=material([.91,.61,.27],'metal'),verdigris=material([.13,.37,.38],'metal')
 const glass=material([.09,.22,.29],'glass'),sun=material([1,.74,.34],'light'),ice=material([.48,.93,1],'light')
 const box=(x,y,z,w,h,d,c)=>m.box(X+x,y,Z+z,w,h,d,c)
 const shaft=(x,y,z,r,h,c,n=12,t=r)=>m.prism(X+x,y,Z+z,r,h,c,compact?Math.max(4,Math.ceil(n/2)):n,t)
 // Rectangular voussoirs follow a tilted orbital plane. Angle measured from the horizon.
 function band(cx,cy,cz,r,w,depth,tilt,from,to,n,c){
  if(compact)n=Math.max(1,Math.ceil(n/2))
  const co=Math.cos(tilt),si=Math.sin(tilt)
  const point=(a,R,d)=>[X+cx+R*Math.cos(a),cy+R*Math.sin(a)*co-d*si,Z+cz+R*Math.sin(a)*si+d*co]
  function section(a){return [point(a,r-w,-depth),point(a,r,-depth),point(a,r,depth),point(a,r-w,depth)]}
  let prev=section(from)
  for(let k=1;k<=n;k++){
   const next=section(from+(to-from)*k/n)
   for(let j=0;j<4;j++)m.quad(prev[j],next[j],next[(j+1)%4],prev[(j+1)%4],c)
   prev=next
  }
  if(to-from<tau-.001){
   m.quad(...section(from),c)
   m.quad(...prev.reverse(),c)
  }
 }
 function tower(x,z,y,h,r){
  shaft(x,y,z,r*1.14,h*.1,basalt)
  shaft(x,y+.1*h,z,r,h*.9,stone,12,.76*r)
  for(const t of [.18,.66,.96])shaft(x,y+h*t,z,r*(1.1-.22*t),.34,brass)
  shaft(x,y+h,z,.9*r,2.4,glass)
  if(!compact)for(let i=0;i<8;i++){
   const a=tau*i/8
   shaft(x+Math.cos(a)*r*.9,y+h,z+Math.sin(a)*r*.9,.12,2.5,brass,4)
  }
  shaft(x,y+h+2.4,z,r*1.03,.3,brass)
  shaft(x,y+h+2.7,z,r,2.3*r,verdigris,12,.14)
  shaft(x,y+h+2.7+2.3*r,z,.16,2.2,brass,6,.035)
 }
 // Arcades, covered galleries and stepped corner spires.
 for(let i=-3;i<=3;i++){
  const x=i*14
  box(x,-.65,0,3.8,13.65,6,stone)
  box(x,-.65,0,5,4,7,basalt)
  box(x,12.4,0,4.6,.6,6.6,brass)
  if(i<3){
   band(x+7,13,0,7,1.5,2.9,0,0,Math.PI,16,stone)
   band(x+7,13,0,5.55,.25,3,0,0,Math.PI,16,brass)
   box(x+7,19.5,0,14,1.6,6.6,basalt)
   box(x+7,21.1,0,14,.32,6.9,brass)
   if(!compact)for(let j=0;j<7;j++)box(x+j*2,21.42,2.8,.26,1.3,.28,stone)
   box(x+7,22.72,2.8,14,.13,.28,brass)
  }
  if(Math.abs(i)>=2){
   box(x,13,0,3.8,6.5,5.8,stone)
   if(Math.abs(i)===3){
    box(x+Math.sign(i)*1.35,19.5,0,2.7,1.6,6.6,basalt)
    box(x+Math.sign(i)*1.35,21.1,0,2.7,.32,6.9,brass)
   }
   tower(x,0,21.42,Math.abs(i)===2?14:7,2.25)
  }
 }
 // Ribbed drum carries the bearings of the armillary.
 shaft(0,-.65,0,12,23,basalt,32,9)
 // Radial buttresses and recessed light wells in front of the tapered core.
 if(!compact)for(let i=0;i<20;i++){
  const a=i*tau/20,x=Math.cos(a),z=Math.sin(a)
  shaft(11.9*x,0,11.9*z,.85,19.5,stone,6,.45)
  shaft(11.9*x,19.5,11.9*z,.56,1.9,verdigris,6,.06)
  const u=Math.cos(a+tau/40),v=Math.sin(a+tau/40)
  shaft(11.35*u,7,11.35*v,.46,10,brass,5,.22)
  shaft(11.62*u,7.2,11.62*v,.24,9.6,ice,5,.12)
 }
 shaft(0,0,0,13,3.7,basalt,32,12.7)
 shaft(0,3.7,0,12.8,.45,brass,32)
 shaft(0,4.15,0,12.7,1.4,stone,32,12.1)
 shaft(0,18,0,12.48,.44,brass,32)
 shaft(0,22.35,0,9.5,6.5,glass,32)
 for(let i=0;i<24;i+=compact?2:1){
  const a=i*tau/24,x=Math.cos(a),z=Math.sin(a)
  shaft(x*9.5,22.35,z*9.5,.4,6.5,stone,6)
  shaft(x*9.92,24,z*9.92,.13,3,ice,4)
 }
 for(const [y,r,h,c,t] of [[22,10,.5,brass,10],[28.85,10,.55,brass,10],[29.4,9.8,3.6,verdigris,4],[33,4,.5,brass,4]])shaft(0,y,0,r,h,c,32,t)
 for(const side of [-1,1]){
  const x=side*16
  tower(x,0,-.65,47.65,2.6)
  box(x,48.6,0,3.6,.72,1.2,brass)
 }
 for(const [r,w,d,t,c] of [[16,.84,.64,0,brass],[14.7,.2,.3,0,ice],[13.2,.64,.42,.76,verdigris],[12.4,.28,.22,.76,brass],[11,.53,.38,-1.14,brass],[9.8,.18,.22,-1.14,ice]]){
  band(0,49,0,r,w,d,t,0,tau,48,c)
 }
 // One illuminated index per real site in the world atlas.
 for(let i=0;i<24;i++){
  const a=tau*i/24
  band(0,49,0,15.2,i%6 ? .95:1.75,.28,0,a-.016,a+.016,1,i%6?ice:sun)
 }
 for(let i=0;i<14;i++){
  const radius=k=>4.8*Math.sin(k*Math.PI/14)
  const height=k=>49-4.8*Math.cos(k*Math.PI/14)
  shaft(0,height(i),0,Math.max(.05,radius(i)),height(i+1)-height(i),sun,24,Math.max(.05,radius(i+1)))
 }
}
