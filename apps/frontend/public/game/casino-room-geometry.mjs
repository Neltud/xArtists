// Original low-poly room: vertex format position, face normal, RGB, emission.
export function buildCasinoRoom(){
 const data=[],colliders=[],cabinets=[];
 const stone=[.34,.27,.25],ivory=[.65,.53,.42],brass=[.64,.42,.18],wood=[.14,.083,.086],dark=[.088,.062,.10],ink=[.065,.045,.086],velvet=[.30,.084,.14],lamp=[1,.72,.37],glass=[.24,.39,.45];
 const mul=(c,s)=>c.map(x=>Math.min(1,x*s));
 function tri(a,b,c,color,em=0){const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;for(const p of [a,b,c])data.push(...p,...n.map(x=>x/l),...color,em);}
 const quad=(a,b,c,d,k,e=0)=>{tri(a,b,c,k,e);tri(a,c,d,k,e)};
 function box(x,y,z,w,h,d,k,e=0){const X=x-w/2,Z=z-d/2,W=x+w/2,D=z+d/2,Y=y+h;const a=[X,y,Z],b=[W,y,Z],c=[W,y,D],f=[X,y,D],A=[X,Y,Z],B=[W,Y,Z],C=[W,Y,D],F=[X,Y,D];for(const q of [[b,a,A,B],[f,c,C,F],[a,f,F,A],[c,b,B,C],[A,F,C,B],[a,b,c,f]])quad(...q,k,e);}
 function lathe(x,y,z,r,R,h,k,e=0,count=12){for(let i=0;i<count;i++){const a=i*2*Math.PI/count,b=(i+1)*2*Math.PI/count;const p=(j,s,t)=>[x+Math.cos(j)*s,t,z+Math.sin(j)*s];quad(p(b,r,y),p(a,r,y),p(a,R,y+h),p(b,R,y+h),k,e);tri([x,y+h,z],p(b,R,y+h),p(a,R,y+h),k,e);}}
 function solid(x,y,z,w,h,d,k){box(x,y,z,w,h,d,k);colliders.push({x,z,w,d});}
 box(0,-.17,-1,12,.17,16,stone);box(0,3.75,-1,12,.20,16,ink);
 box(-6.07,0,-1,.18,3.75,16,wood);box(6.07,0,-1,.18,3.75,16,wood);box(0,0,-9.07,12,3.75,.18,wood);box(0,0,7.07,12,3.75,.18,wood);
 for(let i=-5;i<=5;i++)for(let j=-8;j<=6;j++)box(i,.002,j,.983,.012,.983,mul(stone,.84+((i*17+j*31+1600)%5)*.075));
 box(0,.019,.4,2.4,.013,12.5,[.24,.079,.13]);for(const x of [-1.12,1.12])box(x,.033,.4,.035,.008,12.5,brass);
 for(const x of [-5.91,5.91]){box(x,.02,-1,.12,.17,15.92,stone);box(x,3.23,-1,.18,.37,15.87,ivory);box(x,3.22,-1,.19,.04,15.8,brass,.16);for(const z of [-8,-5.7,-3.4,-1.1,1.2,3.5,5.8]){box(x,.19,z,.13,2.98,.09,brass);box(x,1.43,z+.29,.20,.43,.12,brass);box(x-Math.sign(x)*.12,1.48,z+.29,.05,.33,.13,lamp,.34);}}
 box(0,3.22,-8.89,11.9,.05,.15,brass,.24);box(0,3.23,6.86,11.9,.37,.18,ivory);
 const accent=[[.51,.19,.10],[.26,.28,.59],[.17,.54,.49]],ids=['primordial','lune-argent','atelier-neon'];
 for(let i=0;i<3;i++){const x=(i-1)*3.58,z=-7.65,k=accent[i],front=z+.37;
  box(x,.19,-8.92,2.99,2.87,.15,ivory);box(x,.25,-8.79,2.73,2.71,.12,dark);for(const dx of [-1.36,1.36])box(x+dx,.26,-8.68,.083,2.70,.13,brass,.12);box(x,2.83,-8.67,2.73,.11,.14,brass);
  solid(x,.05,z,1.73,.18,1.1,wood);box(x,.21,z,1.44,.81,.81,ink);box(x,.32,front,1.24,.54,.12,k);box(x,1.02,z-.10,1.48,1.30,1.01,wood);box(x,1.18,front,1.44,1.02,.16,k);box(x,1.30,front+.10,1.30,.73,.11,brass);
  const screen={x,y:1.672,z:front+.162,w:1.20,h:.63};box(x,screen.y-screen.h/2,screen.z-.013,screen.w,screen.h,.025,ink);
  box(x,2.10,front+.035,1.24,.09,.13,brass,.12);box(x,2.32,z-.06,1.50,.17,1.00,k);box(x,2.485,front-.10,1.22,.058,.10,mul(k,1.45),.23);
  quad([x-.72,1.12,front-.025],[x-.68,1.01,front+.38],[x+.68,1.01,front+.38],[x+.72,1.12,front-.025],brass);
  box(x+.37,1.052,front+.23,.26,.055,.16,k,.32);for(const dx of [-.47,-.24])box(x+dx,1.075,front+.13,.13,.04,.095,ivory);box(x,.36,z-.32,1.32,.08,.28,brass);
  cabinets.push({id:ids[i],x,z,screen});
 }
 solid(-4.45,0,2.33,1.10,1.04,4.2,wood);box(-4.43,1.04,2.33,1.27,.14,4.44,ivory);box(-3.85,.21,2.34,.052,.04,4.08,brass);box(-5.84,0,2.35,.20,2.41,4.4,ink);
 for(const y of [.76,1.21,1.68,2.12]){box(-5.72,y,2.34,.27,.066,4.29,wood);box(-5.56,y+.051,2.35,.045,.026,4.20,brass,.11);for(let i=0;i<8;i++){const z=.51+i*.51,h=.11+(i%3)*.035;lathe(-5.69,y+.066,z,.063,.056,h,[glass,[.36,.18,.12],[.29,.36,.19]][i%3],0,6);lathe(-5.69,y+.066+h,z,.025,.023,.058,glass,0,6);}}
 for(const z of [.77,2.29,3.81]){const x=-3.12;lathe(x,.018,z,.27,.22,.07,brass);lathe(x,.08,z,.07,.07,.55,brass);lathe(x,.61,z,.28,.27,.12,velvet);colliders.push({x,z,w:.55,d:.55});}
 for(const z of [-2.4,.55,3.65]){solid(4.86,0,z,1.68,.35,1.8,wood);box(4.83,.34,z,1.62,.17,1.72,velvet);box(5.58,.44,z,.32,.71,1.78,velvet);box(4.90,.47,z-.84,1.50,.18,.21,velvet);box(4.90,.47,z+.84,1.50,.18,.21,velvet);const x=3.10;lathe(x,.012,z,.29,.26,.10,brass);lathe(x,.108,z,.078,.075,.53,wood);lathe(x,.63,z,.46,.43,.11,ivory);lathe(x,.74,z,.055,.027,.17,brass,0,8);lathe(x,.90,z,.14,.11,.115,lamp,.36,9);colliders.push({x,z,w:.88,d:.88});}
 for(const z of [-6.0,-3.0,.6,4.2]){lathe(0,3.22,z,.047,.047,.54,brass);lathe(0,3.11,z,.55,.49,.12,wood);lathe(0,3.08,z,.43,.41,.035,lamp,.70);}
 // Shallow Art Deco ceiling ribs, open handrail approach and inlaid geometric wall art.
 for(const z of [-6.6,-2.6,1.4,5.4]){
  const y=x=>3.16+.51*(1-(x/5.94)**2);
  for(let i=0;i<16;i++){
   const a=-5.94+i*11.88/16,b=-5.94+(i+1)*11.88/16;
   quad([a,y(a),z-.05],[b,y(b),z-.05],[b,y(b),z+.05],[a,y(a),z+.05],brass,.05);
   quad([a,y(a),z+.05],[b,y(b),z+.05],[b,y(b)-.031,z+.05],[a,y(a)-.031,z+.05],ivory);
  }
 }
 for(const z of [-2.4,.55,3.65]){
  box(5.87,1.53,z,.075,.98,1.31,brass);
  box(5.82,1.58,z,.051,.87,1.20,[.176,.12,.17]);
  const x=5.789,y=2.01;
  for(let i=0;i<5;i++){
   const s=.11+i*.079;quad([x,y+s,z],[x,y,z+s],[x,y-s,z],[x,y,z-s],mul([.56,.34,.23],1-i*.125),.06);
  }
 }
 for(const z of [-5.5,-4,-2.5,-1,0.5,2,3.5,5]){
  for(const x of [-.97,.97])quad([x,.037,z-.10],[x+.07,.037,z],[x,.037,z+.10],[x-.07,.037,z],brass,.08);
 }
 box(-1.12,.01,6.89,.23,2.4,.20,brass);box(1.12,.01,6.89,.23,2.4,.20,brass);box(0,2.34,6.89,2.45,.21,.23,brass,.11);box(0,0,6.88,1.97,2.34,.12,ink);
 return {vertices:new Float32Array(data),colliders,cabinets};
}
