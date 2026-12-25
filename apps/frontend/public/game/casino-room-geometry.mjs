// Original grand salon room: vertex format position, face normal, RGB, emission.
export function buildCasinoRoom(){
 const data=[],colliders=[],cabinets=[];
 const stone=[.34,.27,.25],ivory=[.65,.53,.42],brass=[.64,.42,.18],wood=[.14,.083,.086],dark=[.088,.062,.10],ink=[.065,.045,.086],velvet=[.30,.084,.14],lamp=[1,.72,.37],glass=[.24,.39,.45];
 const mul=(c,s)=>c.map(x=>Math.min(1,x*s));
 function tri(a,b,c,color,em=0){const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;for(const p of [a,b,c])data.push(...p,...n.map(x=>x/l),...color,em);}
 const quad=(a,b,c,d,k,e=0)=>{tri(a,b,c,k,e);tri(a,c,d,k,e)};
 function box(x,y,z,w,h,d,k,e=0){const X=x-w/2,Z=z-d/2,W=x+w/2,D=z+d/2,Y=y+h;const a=[X,y,Z],b=[W,y,Z],c=[W,y,D],f=[X,y,D],A=[X,Y,Z],B=[W,Y,Z],C=[W,Y,D],F=[X,Y,D];for(const q of [[b,a,A,B],[f,c,C,F],[a,f,F,A],[c,b,B,C],[A,F,C,B],[a,b,c,f]])quad(...q,k,e);}
 function lathe(x,y,z,r,R,h,k,e=0,count=12){for(let i=0;i<count;i++){const a=i*2*Math.PI/count,b=(i+1)*2*Math.PI/count;const p=(j,s,t)=>[x+Math.cos(j)*s,t,z+Math.sin(j)*s];quad(p(b,r,y),p(a,r,y),p(a,R,y+h),p(b,R,y+h),k,e);tri([x,y+h,z],p(b,R,y+h),p(a,R,y+h),k,e);}}
 function solid(x,y,z,w,h,d,k){box(x,y,z,w,h,d,k);colliders.push({x,z,w,d});}
 // Bevelled extrusion and open annular metal fixtures, not textured cubes/discs.
 function bevelBox(x,y,z,w,h,d,r,k){const X=w/2,Z=d/2,b=Math.min(r,X*.45,Z*.45),ring=[[-X+b,-Z],[X-b,-Z],[X,-Z+b],[X,Z-b],[X-b,Z],[-X+b,Z],[-X,Z-b],[-X,-Z+b]];const q=(p,t)=>[x+p[0],t,z+p[1]];for(let i=0;i<8;i++){const a=ring[i],c=ring[(i+1)%8];quad(q(a,y),q(c,y),q(c,y+h),q(a,y+h),k);tri([x,y+h,z],q(c,y+h),q(a,y+h),k);tri([x,y,z],q(a,y),q(c,y),k);}}
 function ring(x,y,z,r,inner,h,k,e=0,count=24){const p=(a,s,t)=>[x+Math.cos(a)*s,t,z+Math.sin(a)*s];for(let j=0;j<count;j++){const a=j*Math.PI*2/count,b=(j+1)*Math.PI*2/count;quad(p(a,r,y),p(b,r,y),p(b,r,y+h),p(a,r,y+h),k,e);quad(p(b,inner,y),p(a,inner,y),p(a,inner,y+h),p(b,inner,y+h),k,e);quad(p(a,inner,y+h),p(b,inner,y+h),p(b,r,y+h),p(a,r,y+h),k,e);quad(p(a,r,y),p(b,r,y),p(b,inner,y),p(a,inner,y),k,e);}}

 // Grand salon: 26 × 32 m; all furniture below participates in the same
 // conservative walk collision envelope, while high fixtures are decorative.
 const W=26,D=32,back=-18,front=14,H=8.2,center=-2;
 const marble=[.49,.46,.39],cream=[.81,.74,.60],gold=[.77,.57,.30],black=[.105,.105,.12],wine=[.22,.070,.113],teal=[.11,.22,.21];
 const floor=(x,z,w,d,k,y=.014)=>quad([x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],k);
 box(0,-.19,center,W,.19,D,marble);box(0,H,center,W,.24,D,dark);
 box(-13.09,0,center,.18,H,D,wood);box(13.09,0,center,.18,H,D,wood);box(0,0,back-.09,W,H,.18,wood);box(0,0,front+.09,W,H,.18,wood);
 // Marble perimeter and deep burgundy woven carpet; geometric brass/stone inlays.
 for(let x=-12;x<=12;x+=2)for(let z=-17;z<=13;z+=2)floor(x,z,1.98,1.98,mul(marble,.92+((x*13+z*7+1200)%6)*.025));
 floor(0,center,7.2,31.7,wine,.023);for(const x of [-3.45,3.45]){floor(x,center,.045,31.5,gold,.025);floor(x+Math.sign(x)*.25,center,.04,31.5,cream,.025);}
 for(let z=-16;z<=12;z+=1.8)for(const x of [-2.9,2.9]){const y=.027,r=.17;quad([x,y,z-r],[x-r*.65,y,z],[x,y,z+r],[x+r*.65,y,z],gold);}
 // Pilasters, mahogany panels, brass borders, paired stepped capitals.
 for(const side of [-1,1]){
  const wall=side*12.89;
  for(const z of [-15,-9,-3,3,9]){
   box(wall,.38,z,.18,6.6,4.78,black);box(wall-side*.13,.60,z,.15,5.95,4.34,teal);
   for(const a of [-2.24,2.24])box(wall-side*.23,.49,z+a,.12,6.3,.075,gold);
   for(const y of [.5,6.82])box(wall-side*.23,y,z,.12,.085,4.55,gold);
   // large geometric fan panel in bas-relief, alternating jade and garnet;
   // it is architectural ornament, not a game status or advertisement.
   const x=wall-side*.34,cy=4.26;
   for(let j=0;j<12;j++){const a=j*Math.PI/12,b=(j+1)*Math.PI/12;tri([x,cy,z],[x,cy+Math.sin(a)*1.32,z+Math.cos(a)*1.48],[x,cy+Math.sin(b)*1.32,z+Math.cos(b)*1.48],j%2?mul(gold,.72):gold);}
   box(x-side*.03,2.1,z,.10,.53,.20,brass);box(x-side*.09,2.18,z,.09,.38,.16,lamp,.34);
  }
  for(const y of [.20,7.04,7.34,7.63])box(wall-side*.18,y,center,.34,.15,31.8,y===7.34?gold:cream);
 }
 // Structural colonnade, widened promenade with exact collision for each plinth.
 for(const x of [-5.6,5.6])for(const z of [-13,-5,3,11]){
  solid(x,0,z,1.06,.22,1.06,black);box(x,.22,z,.88,.17,.88,gold);lathe(x,.39,z,.40,.34,6.34,cream,0,12);box(x,6.73,z,.92,.19,.92,gold);box(x,6.92,z,1.18,.24,1.18,cream);
  for(let j=0;j<8;j++){const a=j*Math.PI/4;const cx=x+Math.cos(a)*.35,cz=z+Math.sin(a)*.35;box(cx,.52,cz,.035,6.05,.035,mul(gold,.76));}
 }
 // A deep coffered central vault and side ceilings, all built from actual solids.
 for(const z of [-14,-8,-2,4,10]){
  box(0,7.37,z,11.1,.20,.24,cream);box(0,7.23,z,11.0,.11,.14,gold);
  for(const x of [-8.85,8.85]){box(x,7.42,z,6.22,.16,5.55,wood);box(x,7.23,z,5.85,.14,5.14,black);for(const dx of [-2.75,2.75])box(x+dx,7.17,z,.07,.07,5.1,gold,.08);for(const dz of [-2.42,2.42])box(x,7.17,z+dz,5.5,.07,.07,gold,.08);}
 }
 for(const x of [-5.37,5.37])box(x,7.39,center,.36,.25,31.7,cream);
 for(const z of [-10.5,-1.7,7.0]){
  // Tiered octagonal chandeliers: suspended rings, individually modelled drops.
  lathe(0,6.3,z,.065,.065,1.22,gold,0,8);
  for(const [y,r] of [[5.56,1.55],[5.90,1.14],[6.19,.67]]){
   ring(0,y,z,r,r*.79,.105,brass,0,16);ring(0,y-.045,z,r*.95,r*.84,.045,lamp,.20,16);
   for(let j=0;j<12;j++){const a=j*Math.PI/6,x=Math.cos(a)*r*.9,zz=z+Math.sin(a)*r*.9;lathe(x,y-.30,zz,.055,.030,.28,cream,.10,6);lathe(x,y-.055,zz,.075,.049,.10,lamp,.34,6);}
  }
 }
 // Architectural focal wall, tall glazed recess, no bare black void.
 for(const x of [-9,-3,3,9]){box(x,.12,back+.20,5.52,6.75,.28,black);box(x,.31,back+.38,5.1,6.38,.18,teal);for(const a of [-2.52,2.52])box(x+a,.28,back+.51,.09,6.47,.10,gold);box(x,6.57,back+.5,5.15,.095,.15,gold);}
 for(const x of [-1.6,1.6]){box(x,.00,front-.18,.35,4.7,.32,gold);box(x,.0,front-.38,.28,4.4,.15,cream);}box(0,4.66,front-.18,3.55,.47,.3,gold);box(0,.0,front-.18,2.86,4.55,.10,black);
 // 3 distinct demo types, 9 physically separate cabinets. Replica banks use the
 // same immutable free local engine; no new random outcomes or reward rules.
 const accent=[[.51,.19,.10],[.26,.28,.59],[.17,.54,.49]],ids=['primordial','lune-argent','atelier-neon'];
 const addCabinet=(x,z,i,id)=>{
  const k=accent[i],fz=z+.55,machineId=ids[i];
  box(x,.05,z,1.84,.19,1.32,black);colliders.push({x,z:z+.13,w:1.84,d:1.58});bevelBox(x,.24,z,1.55,.84,.96,.13,wood);box(x,.34,fz,1.42,.51,.10,k);bevelBox(x,.93,z-.04,1.65,1.43,1.1,.13,black);
  box(x,1.18,fz,1.55,1.04,.14,k);box(x,1.26,fz+.09,1.41,.84,.10,gold);
  const screen={x,y:1.69,z:fz+.148,w:1.30,h:.73};box(x,screen.y-screen.h/2,screen.z-.014,screen.w,screen.h,.025,ink);
  for(const dx of [-.80,.80]){box(x+dx,.41,fz-.015,.055,2.00,.075,gold);box(x+dx*.92,2.18,fz-.01,.055,.29,.12,cream);}
  bevelBox(x,2.34,z-.02,1.69,.23,1.04,.14,k);bevelBox(x,2.57,z-.02,1.49,.12,.92,.16,wood);box(x,2.49,fz+.02,1.46,.06,.10,mul(k,1.42),.18);
  quad([x-.76,1.15,fz-.12],[x-.72,1.00,fz+.35],[x+.72,1.00,fz+.35],[x+.76,1.15,fz-.12],gold);
  box(x+.40,1.045,fz+.25,.29,.045,.16,k);for(const dx of [-.46,-.23,0])box(x+dx,1.075,fz+.12,.13,.04,.095,ivory);
  for(const dx of [-.61,.61]){box(x+dx,.51,fz+.04,.13,.26,.027,black);for(let n=0;n<5;n++)box(x+dx,.53+n*.045,fz+.059,.09,.014,.025,gold);}
  box(x,.34,z-.31,1.42,.08,.28,gold);cabinets.push({id,machineId,x,z,screen});
 };
 // Keep the original three identifiers and exact central trajectory.
 for(let i=0;i<3;i++)addCabinet((i-1)*3.58,-7.65,i,ids[i]);
 for(const [bank,x] of [[2,-9.6],[3,9.6]])for(let i=0;i<3;i++)addCabinet(x,[-12,-3,6][i],i,ids[i]+'-'+bank);
 // Quiet seating rather than a row of filler: upholstered curved backs,
 // stone tables with lamps, grouped in the rear lounge away from every approach.
 for(const side of [-1,1])for(const z of [-15,10.6]){
  const x=side*11.4;
  solid(x,0,z,1.75,.32,2.72,black);box(x,.31,z,1.65,.20,2.62,velvet);box(x+side*.66,.5,z,.33,.79,2.68,velvet);
  for(const a of [-1.25,1.25])box(x,.49,z+a,1.5,.24,.21,velvet);
  const tx=x-side*1.95;lathe(tx,.014,z,.31,.29,.10,brass);lathe(tx,.11,z,.09,.085,.56,wood);lathe(tx,.67,z,.52,.48,.10,cream);lathe(tx,.77,z,.055,.035,.15,gold,0,8);lathe(tx,.92,z,.16,.12,.12,lamp,.25,10);colliders.push({x:tx,z,w:1.04,d:1.04});
 }
 return {vertices:new Float32Array(data),colliders,cabinets,bounds:Object.freeze({minX:-12.64,maxX:12.64,minZ:-17.64,maxZ:13.64}),size:Object.freeze({width:W,depth:D,height:H})};
}
