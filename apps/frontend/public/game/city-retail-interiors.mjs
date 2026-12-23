// Four original stores with actual display furniture, not checkout listings.
// Measurements in metres; fixture bounds also drive walking collision.
export function retailFixtures(site,width,depth){
 const layout={
  'book-hall':['library','library','book-table','library'],
  'design-hall':['ceramics','design-case','design-case','ceramics'],
  'travel-hall':['travel-wall','travel-wall','globe-case','travel-wall'],
  'stage-hall':['costume','stage-case','stage-case','costume']
 };
 const kinds=layout[site.id];if(!kinds)return [];
 return [-1,1].flatMap((side,i)=>[-1,1].map((row,j)=>({
  kind:kinds[2*i+j],x:side*(width/2-.69),z:row*(depth/2-2.15),w:1.04,d:1.8,h:2.7,side
 })));
}
export function retailInterior(m,room,M){
 const palette={wood:M([.35,.20,.12],'wood'),stone:M([.73,.67,.57],'limestone'),bronze:M([.72,.51,.28],'metal'),
 light:M([1,.80,.52],'light'),glass:M([.24,.39,.45],'glass'),night:M([.12,.09,.18],'plaster')};
 const p=palette;
 for(const f of room.fixtures||[]){
  const x=f.x,z=f.z,s=f.side;
  const B=(dx,y,dz,w,h,d,c)=>m.box(x+s*dx,y,z+dz,w,h,d,c);
  // Side wall case; products remain within verified footprint.
  B(.44,0,0,.12,2.7,1.8,p.wood);B(0,.01,0,1.04,.12,1.8,p.stone);
  for(const z0 of [-.84,.84])B(0,.13,z0,1.04,2.47,.10,p.wood);
  B(0,2.60,0,1.04,.1,1.8,p.bronze);B(-.32,2.55,0,.12,.04,1.52,p.light);
  if(['library','book-table'].includes(f.kind)){
   for(let level=0;level<4;level++){
    const y=.18+level*.58;B(0,y,0,1.04,.075,1.64,p.wood);
    for(let i=0;i<9;i++){
     const w=.08+((i+level)%3)*.035,h=.29+((i*3+level)%5)*.043;
     const c=M([[.47,.20,.16],[.27,.39,.32],[.56,.42,.23],[.30,.26,.45]][(i+level)%4],'plaster');
     const zz=(i-4)*.17;B(-.19,y+.08,zz,.42,h,w,c);B(-.411,y+.22,zz,.015,.025,w*.7,p.bronze);
    }
   }
  }else if(f.kind==='ceramics'||f.kind==='design-case'){
   for(let i=0;i<2;i++){
    const y=.14+i*1.1;B(0,y,0,1.04,.14,1.65,p.stone);
    for(const zz of [-.39,.38]){
     const c=M(i?[.31,.53,.52]:[.73,.40,.22],'plaster');
     m.prism(x-s*.14,y+.14,z+zz,.21,.17,c,12,.27);
     m.prism(x-s*.14,y+.31,z+zz,.27,.25,c,12,.12);
     m.prism(x-s*.14,y+.56,z+zz,.12,.10,c,12,.16);
    }
   }
   for(const zz of [-.65,.65])B(-.44,.22,zz,.035,1.9,.035,p.bronze);
  }else if(f.kind==='travel-wall'||f.kind==='globe-case'){
   B(.21,.42,0,.11,1.92,1.64,p.glass);
   for(let i=0;i<3;i++){B(.13,.75+i*.45,0,.05,.22,1.20,p.stone);B(.095,.79+i*.45,-.27,.03,.10,.46,p.bronze)}
   for(const zz of [-.40,.40]){
    B(-.15,.18,zz,.54,.42,.58,p.bronze);
    m.prism(x-s*.15,.62,z+zz,.27,.45,p.glass,16,.20);
    m.prism(x-s*.15,1.07,z+zz,.20,.19,p.glass,16,.05);
   }
  }else{
   B(.34,.13,0,.12,2.4,1.63,p.night);
   for(const zz of [-.42,.42]){
    B(-.18,.16,zz,.58,.12,.68,p.bronze);m.prism(x-s*.18,.28,z+zz,.255,.34,p.night,12,.27);
    B(-.22,.65,zz,.32,.88,.53,M([.51,.19,.32],'plaster'));
    B(-.24,1.05,zz,.33,.23,.69,p.bronze);
    m.prism(x-s*.24,1.54,z+zz,.14,.18,p.stone,12,.11);
   }
  }
 }
 // Warm ceiling-level spot bars sit over cabinets, aisle stays unobstructed.
 for(const side of [-1,1])for(const z of [-room.depth*.27,room.depth*.27]){
  m.box(side*(room.width/2-.72),room.height-.19,z,.5,.13,1.75,p.bronze);
  for(const q of [-.53,0,.53])m.box(side*(room.width/2-.72),room.height-.23,z+q,.29,.04,.21,p.light);
 }
}
