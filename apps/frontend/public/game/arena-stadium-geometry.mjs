// Authored stadium architecture, visually metric field and continuous rounded
// bowl. The canonical deterministic match remains in its original coordinates.
// This display transform is strictly monotone and maps goal and field boundaries
// exactly; gameplay/replay, possession and scoring never read render coordinates.
const FOOTBALL=Object.freeze({halfX:52.5,halfZ:34,goal:3.66,goalY:2.35,outerX:63.6,outerZ:47.6,innerX:55.25,innerZ:36.0,rows:12,height:13.6});
const BASKET=Object.freeze({halfX:14,halfZ:8,goal:.48,goalY:3.05,outerX:26.8,outerZ:20.8,innerX:16.5,innerZ:10.4,rows:10,height:11.2});
export function arenaWorld(sport){if(sport==='football')return FOOTBALL;if(sport==='basketball')return BASKET;throw Error('Discipline indisponible');}
export function arenaDisplay(sport,x,z){
 if(sport!=='football')return {x,z};
 const az=Math.abs(z),near=3.1,goal=FOOTBALL.goal;
 const mapped=az<=near?az*goal/near:goal+(az-near)*(FOOTBALL.halfZ-goal)/(14-near);
 return {x:x*FOOTBALL.halfX/24,z:Math.sign(z)*mapped};
}
const ring=(rx,rz,r,y)=>Array.from({length:64},(_,i)=>{
 const s=Math.floor(i/16),j=i%16,k=12;
 if(j<k){const t=j/k;return s===0?[rx,y,-rz+r+2*(rz-r)*t]:s===1?[rx-r-2*(rx-r)*t,y,rz]:s===2?[-rx,y,rz-r-2*(rz-r)*t]:[-rx+r+2*(rx-r)*t,y,-rz];}
 const a=s*Math.PI/2+(j-k)*Math.PI/8,cx=s===0||s===3?rx-r:-rx+r,cz=s<2?rz-r:-rz+r;
 return [cx+r*Math.cos(a),y,cz+r*Math.sin(a)];
});
const dim=(c,k)=>c.map(v=>v*k),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const stone=[.49,.47,.45],concrete=[.40,.41,.42],silver=[.65,.69,.72],navy=[.12,.18,.27],gold=[.72,.59,.36],aisle=[.57,.55,.49],light=[.92,.94,1];
const seatColors=[[.25,.25,.48],[.36,.29,.62],[.46,.42,.67],[.13,.22,.35],[.60,.55,.68]],skin=[[.62,.42,.30],[.38,.25,.19],[.77,.58,.42],[.53,.39,.30]];
// One ring uses 64 bays including four true rounded corners, no open sides.
// Continuous treads and risers are structural, not floating seat decals.
export function appendStadiumBowl(m,sport){
 const q=arenaWorld(sport),n=q.rows,curve=2.7,roofY=q.height;let seats=0,steps=0,crowd=0;
 const strip=(a,b,c,e=0)=>{for(let i=0;i<64;i++){const j=(i+1)%64;m.quad(a[i],a[j],b[j],b[i],c,e)}};
 const shape=(offset,y)=>{const t=offset/n;return ring(q.innerX+(q.outerX-q.innerX-1.0)*t,q.innerZ+(q.outerZ-q.innerZ-1.0)*t,curve+(sport==='football'?4.1:3.5)*t,y)};
 const tierY=j=>.42+j*.55+(j>=7?.87:0),at=(x,y,z,ux,uz,nx,nz,u,v)=>[x+ux*u+nx*v,y,z+uz*u+nz*v];
 // Actual perimeter apron under the stadium, with distinct green pitch/court.
 const foundation=ring(q.outerX,q.outerZ,7.3,-.08);
 for(let i=0;i<64;i++)m.tri([0,-.08,0],foundation[i],foundation[(i+1)%64],concrete);
 for(let j=0;j<n;j++){
  const y=tierY(j),a=shape(j,y),b=shape(j+1,y),floor=shape(j,j===0?-.08:tierY(j-1));
  strip(floor,a,dim(stone,j>=7?.82:1));strip(a,b,dim(concrete,.91+(j%3)*.035));
  // A full elevated concourse behind the lower tier, with real continuous floor.
  if(j===6){const concourse=shape(j+1,y+.04);strip(b,concourse,aisle);}
  for(let i=0;i<64;i++){
   const k=(i+1)%64,A=mix(a[i],b[i],.53),B=mix(a[k],b[k],.53),dx=B[0]-A[0],dz=B[2]-A[2],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,nx=uz,nz=-ux;
   const halfSeat=sport==='football'?.36:.27,count=Math.max(1,Math.floor(L/(sport==='football'?1.0:.70)));
   for(let h=0;h<count;h++){
    const [x,,z]=mix(A,B,(h+.5)/count),axisGap=(Math.abs(x)<1.55&&Math.abs(z)>q.innerZ-1)||(Math.abs(z)<1.55&&Math.abs(x)>q.innerX-1);
    // Eight visible radial circulation aisles. Treads remain continuous; no
    // implied spectator traversal physics yet. No seats across those aisles.
    if(axisGap||(i%8===0&&h===0)){
     const P=(u,Y,v)=>at(x,Y,z,ux,uz,nx,nz,u,v);m.quad(P(-.50,y+.025,-.31),P(.50,y+.025,-.31),P(.50,y+.025,.30),P(-.50,y+.025,.30),aisle);steps++;continue;
    }
    const C=seatColors[(Math.floor(i/4)+Math.floor(j/3))%seatColors.length],P=(u,Y,v)=>at(x,Y,z,ux,uz,nx,nz,u,v);
    // A seat pan, front lip, back and slender edge: actual independent geometry
    // in the true local tangent frame, never an image of seating.
    m.quad(P(-halfSeat,y+.18,-.24),P(halfSeat,y+.18,-.24),P(halfSeat,y+.18,.20),P(-halfSeat,y+.18,.20),C);
    m.quad(P(-halfSeat,y+.10,-.24),P(halfSeat,y+.10,-.24),P(halfSeat,y+.18,-.24),P(-halfSeat,y+.18,-.24),dim(C,.73));
    m.quad(P(-halfSeat,y+.15,.20),P(halfSeat,y+.15,.20),P(halfSeat,y+.53,.31),P(-halfSeat,y+.53,.31),dim(C,1.10));
    if(sport==='basketball'){
     // The smaller indoor bowl has spare geometry budget: complete the seat
     // underside, two ends and back shell rather than decorative padding.
     m.quad(P(-halfSeat,y+.10,-.24),P(-halfSeat,y+.14,.20),P(halfSeat,y+.14,.20),P(halfSeat,y+.10,-.24),dim(C,.65));
     for(const side of [-1,1]){const u=side*halfSeat;m.quad(P(u,y+.10,-.24),P(u,y+.18,-.24),P(u,y+.18,.20),P(u,y+.14,.20),dim(C,.77));m.quad(P(u,y+.15,.20),P(u,y+.53,.31),P(u,y+.53,.37),P(u,y+.15,.26),dim(C,.82));}
     m.quad(P(-halfSeat,y+.15,.26),P(halfSeat,y+.15,.26),P(halfSeat,y+.53,.37),P(-halfSeat,y+.53,.37),dim(C,.78));
    }
    seats++;
    if((i*19+h*7+j*11)%5===0){
     const c=seatColors[(i+h+j+2)%5],head=skin[(i+h+j)%4],y0=y+.20;
     // Sparse visibly seated visitor silhouettes (12 triangles), bounded static
     // cost. Their feet/body remain on actual row geometry.
     m.quad(P(-.18,y0,-.12),P(.18,y0,-.12),P(.15,y0+.35,-.10),P(-.15,y0+.35,-.10),c);
     m.quad(P(-.18,y0,.04),P(.18,y0,.04),P(.15,y0+.35,.05),P(-.15,y0+.35,.05),dim(c,.78));
     const top=P(0,y0+.62,-.03),bottom=P(0,y0+.38,-.03),l=P(-.12,y0+.50,-.03),r=P(.12,y0+.50,-.03),front=P(0,y0+.50,-.15),back=P(0,y0+.50,.08);
     for(const [a,b] of [[l,front],[front,r],[r,back],[back,l]]){m.tri(top,a,b,head);m.tri(bottom,b,a,dim(head,.9));}crowd++;
    }
   }
  }
  // Row-end silver nosing follows every curved bay; upper tier starts after
  // the existing lower bowl, with an explicit edge/guard rather than floating rows.
  if(j===6||j===n-1){const edge=shape(j+1,y+.77);strip(b,edge,navy);const rail=shape(j+1,y+.84);strip(edge,rail,silver);}
 }
 // Deep exterior wall and narrow silver perimeter canopy, leaving the full
 // field and front seating rings open to daylight. Its supporting bays meet
 // the wall and canopy at exact endpoints.
 const wallBottom=ring(q.outerX,q.outerZ,7.0,-.08),wallTop=ring(q.outerX,q.outerZ,7.0,roofY-.65),roofOuter=ring(q.outerX,q.outerZ,7.0,roofY),roofInner=ring(q.outerX-3.0,q.outerZ-3.0,6.1,roofY-.65);
 // Four genuine 5.8m facade passages at ground level in the rendered
 // concourse wall (seating remains non-walkable in this local match).
 for(let i=0;i<64;i++){const j=(i+1)%64,k=i%16,A=wallBottom[i],B=wallBottom[j],L=Math.hypot(B[0]-A[0],B[2]-A[2]);
  const lo=k===6?Math.min(.9,2.9/L):0,hi=k===5?Math.max(.1,1-2.9/L):1;
  const P=(t,y)=>[A[0]+(B[0]-A[0])*t,y,A[2]+(B[2]-A[2])*t];
  if(k===5||k===6){m.quad(P(lo,-.08),P(hi,-.08),P(hi,2.7),P(lo,2.7),navy);m.quad(P(0,2.7),P(1,2.7),wallTop[j],wallTop[i],navy);}
  else{
   const P2=(v,y)=>[v[0],y,v[2]];m.quad(A,B,P2(B,3.05),P2(A,3.05),stone);
   m.quad(P2(A,3.05),P2(B,3.05),P2(B,roofY-1.6),P2(A,roofY-1.6),navy);
   m.quad(P2(A,roofY-1.6),P2(B,roofY-1.6),wallTop[j],wallTop[i],silver);
  }
 }
 strip(wallTop,roofOuter,silver);strip(roofOuter,roofInner,dim(silver,.92));
 for(let i=0;i<64;i+=4){const a=roofOuter[i],b=roofInner[i],ground=[a[0],-.04,a[2]];m.beam(ground,a,.29,stone,0,4);m.beam(a,b,.12,gold,0,4);const k=(i+2)%64;m.beam(roofInner[i],roofInner[k],.075,light,.7,4);}
 // Two real scoreboards anchored to the enclosing wall, both read by
 // fans facing the far touchline. Dynamic match score is rendered separately.
 for(const sign of [-1,1]){
  const z=sign*(q.outerZ-.35),y=roofY-3.7;
  m.box(0,y,z,13.2,2.50,.42,navy);m.box(0,y+2.50,z,13.5,.18,.46,gold);
  for(const x of [-6.28,6.28])m.box(x,y,z,.22,2.5,.48,silver);
 }
 // Stadium entry and return remain the original city game controls.
 return {seats,crowd,steps,rows:n,outer:[q.outerX*2,q.outerZ*2],pitch:[q.halfX*2,q.halfZ*2],corners:4};
}
