// Fictional ART HUNTER world geography. All distances are simulated game units.
// Coast strips are shared by rendering, minimap and collision; no swimming yet.
export const cityBounds=Object.freeze({minX:-142,maxX:142,minZ:-72,maxZ:98});
export const worldBounds=Object.freeze({minX:-250,maxX:325,minZ:-150,maxZ:170});
export const continents=Object.freeze([
 {id:'aurora',name:'Aurora · continent principal',rows:[[-150,-28,20],[-136,-91,75],[-112,-177,128],[-88,-205,155],[-72,-197,162],[-38,-220,173],[0,-235,171],[37,-215,163],[72,-201,161],[98,-184,146],[100,-181,55],[122,-145,41],[143,-76,5],[150,-37,-20]]},
 {id:'elysia',name:'Elysia · île orientale',rows:[[-105,243,263],[-91,221,292],[-65,205,306],[-30,196,312],[0,194,307],[26,207,313],[58,218,292],[83,239,280],[100,251,260]]}
]);
export const crossing=Object.freeze({minX:150,maxX:220,minZ:-5.5,maxZ:5.5});
export const destinations=Object.freeze([
 {id:'aurora-west',name:'Côte des artistes',region:'Aurora',door:{x:-205,z:10},description:'Promenade littorale',service:'tours'},
 {id:'aurora-north',name:'Observatoire des glaces',region:'Aurora',door:{x:-15,z:-138},description:'Approche du mur nord',service:'academy'},
 {id:'aurora-south',name:'Baie de Sfumato',region:'Aurora',door:{x:-90,z:120},description:'Baie et esplanade',service:'museum'},
 {id:'elysia-port',name:'Port d’Elysia',region:'Elysia',door:{x:222,z:0},description:'Arrivée par le pont',service:'guide'},
 {id:'elysia-cape',name:'Cap des Lumières',region:'Elysia',door:{x:258,z:-76},description:'Promenade du cap',service:'gallery-builder'},
 {id:'elysia-south',name:'Plage des Aurores',region:'Elysia',door:{x:254,z:70},description:'Littoral oriental',service:'venues'}
]);
function strip(rows,z){
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i];if(z<a[0]||z>b[0])continue;
  const t=(z-a[0])/(b[0]-a[0]);return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
 }return null;
}
export function landAt(x,z){
 if(![x,z].every(Number.isFinite))return false;
 if(x>=crossing.minX&&x<=crossing.maxX&&z>=crossing.minZ&&z<=crossing.maxZ)return true;
 return continents.some(c=>{const r=strip(c.rows,z);return !!r&&x>=r[0]&&x<=r[1]});
}
export function coastBlocked(x,z,r=.65){
 if(!landAt(x,z))return true;
 for(let i=0;i<8;i++){const a=i*Math.PI/4;if(!landAt(x+Math.cos(a)*r,z+Math.sin(a)*r))return true}
 return false;
}
export function regionAt(x,z){
 if(x>=cityBounds.minX&&x<=cityBounds.maxX&&z>=cityBounds.minZ&&z<=cityBounds.maxZ)return null;
 if(x>=crossing.minX&&x<=crossing.maxX&&Math.abs(z)<=crossing.maxZ)return 'Pont d’Elysia';
 return x>=194?'Elysia':'Aurora · littoral';
}
export function addWorldGeography(m){
 const ocean=Object.assign([.065,.23,.34],{material:[8,.19,.08]}),ground=[.25,.34,.28],sand=Object.assign([.62,.56,.42],{material:[1,.88,0]}),shallows=Object.assign([.11,.39,.42],{material:[8,.26,.03]}),foam=Object.assign([.54,.72,.72],{material:[10,.56,0]}),ice=Object.assign([.48,.72,.83],{material:[11,.46,.05]});
 const b=worldBounds,quad=(a,c,d,e,color)=>m.quad(a,c,d,e,color);
 quad([b.minX-5,-.17,b.minZ-5],[b.minX-5,-.17,b.maxZ+5],[b.maxX+5,-.17,b.maxZ+5],[b.maxX+5,-.17,b.minZ-5],ocean);
 for(const continent of continents){
  const rows=continent.rows;
  for(let i=1;i<rows.length;i++){
   const [z,l,r]=rows[i-1],[Z,L,R]=rows[i];
   quad([l,-.05,z],[L,-.05,Z],[R,-.05,Z],[r,-.05,z],ground);
   quad([l,-.05,z],[L,-.05,Z],[L+Math.min(3,(R-L)/4),-.048,Z],[l+Math.min(3,(r-l)/4),-.048,z],sand);
   quad([r,-.05,z],[R,-.05,Z],[R-Math.min(3,(R-L)/4),-.048,Z],[r-Math.min(3,(r-l)/4),-.048,z],sand);
   // Bands stay outside the exact navigable shoreline. The shader animates
   // the surface only, preserving the shared collision geometry.
   for(const side of [-1,1]){
    const x=side<0?l:r,X=side<0?L:R;
    quad([x,-.15,z],[X,-.15,Z],[X+side*5,-.15,Z],[x+side*5,-.15,z],shallows);
    quad([x+side*.12,-.137,z],[X+side*.12,-.137,Z],[X+side*.72,-.137,Z],[x+side*.72,-.137,z],foam);
   }
  }
 }
 m.box((crossing.minX+crossing.maxX)/2,-.12,0,crossing.maxX-crossing.minX,.18,11,[.25,.28,.33]);
 for(let x=162;x<=201;x+=9)m.box(x,-.37,0,1.3,.28,9.7,[.40,.43,.48]);
 for(const [i,d] of destinations.entries()){
  const {x,z}=d.door,stone=[.48,.46,.39],inlay=[.78,.66,.42];
  // Flush surfaces: every authored plaza is walkable and does not obstruct its destination.
  m.prism(x,-.045,z,4.1,.07,stone,18,4.1);
  m.prism(x,.026,z,3.8,.008,[.23,.33,.36],18,3.8);
  m.prism(x,.036,z,.72,.012,inlay,12,.72);
  for(let k=0;k<8;k++){const a=k*Math.PI/4,P=(r,t)=>[x+Math.cos(t)*r,.051,z+Math.sin(t)*r];m.tri(P(.75,a),P(3.55,a-.035),P(3.55,a+.035),inlay);}
  // Different flat landscape signatures without phantom collision objects.
  for(let k=0;k<4;k++){const a=k*Math.PI/2+i*.35;const P=(r,t)=>[x+Math.cos(t)*r,.049,z+Math.sin(t)*r];m.quad(P(2.4,a),P(2.95,a),P(2.95,a+.34),P(2.4,a+.34),i%2?[.44,.65,.68]:[.67,.57,.45]);}
 }
 // Faceted glacial perimeter, outside the collision bounds, continuous at corners.
 const wall=(x0,z0,x1,z1)=>{const count=Math.ceil(Math.hypot(x1-x0,z1-z0)/10);for(let i=0;i<count;i++){
  const t=i/count,u=(i+1)/count,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,X=x0+(x1-x0)*u,Z=z0+(z1-z0)*u;
  // Height is a function of global coordinates so corner segments agree.
  const height=(x,z)=>15+5*Math.sin(x*.073+z*.051)**2+2*Math.cos(x*.17-z*.11);
  const h=height(x,z),H=height(X,Z),nx=-(z1-z0)/Math.hypot(x1-x0,z1-z0),nz=(x1-x0)/Math.hypot(x1-x0,z1-z0);
  const A=[x,-.2,z],B=[X,-.2,Z],C=[X,H,Z],D=[x,h,z];
  const P=[x-nx*3.2,h-1.6,z-nz*3.2],Q=[X-nx*3.2,H-1.6,Z-nz*3.2];
  quad(A,B,C,D,ice);quad(D,C,Q,P,[.77,.88,.92]);
  quad([x-nx*3.2,-.2,z-nz*3.2],P,Q,[X-nx*3.2,-.2,Z-nz*3.2],ice);
  const mid=[(x+X)/2+nx*.035,(h+H)*.31,(z+Z)/2+nz*.035];
  m.tri([x+nx*.035,.1,z+nz*.035],[x+nx*.035,h,z+nz*.035],mid,[.64,.82,.89]);
 }};
 wall(b.minX,b.minZ,b.maxX,b.minZ);wall(b.maxX,b.minZ,b.maxX,b.maxZ);wall(b.maxX,b.maxZ,b.minX,b.maxZ);wall(b.minX,b.maxZ,b.minX,b.minZ);
}
export function drawWorldMap(ctx,mx,mz,width,height){
 ctx.fillStyle='#15394b';ctx.fillRect(0,0,width,height);
 ctx.fillStyle='#59756b';
 for(const c of continents){
  ctx.beginPath();c.rows.forEach(([z,l],i)=>i?ctx.lineTo(mx(l),mz(z)):ctx.moveTo(mx(l),mz(z)));
  for(const [z,,r] of [...c.rows].reverse())ctx.lineTo(mx(r),mz(z));ctx.closePath();ctx.fill();
 }
 ctx.fillStyle='#a5a9aa';ctx.fillRect(mx(crossing.minX),mz(crossing.minZ),mx(crossing.maxX)-mx(crossing.minX),mz(crossing.maxZ)-mz(crossing.minZ));
 ctx.strokeStyle='#b9e8f4';ctx.lineWidth=2;ctx.strokeRect(1,1,width-2,height-2);
 for(const d of destinations){ctx.fillStyle='#eed19a';ctx.fillRect(mx(d.door.x)-1.5,mz(d.door.z)-1.5,3,3)}
}
