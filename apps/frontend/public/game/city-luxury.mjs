// Original procedural luxury design. Material descriptors are render-only.
export const MATERIAL=Object.freeze({stone:1,marble:2,metal:3,glass:4,wood:5,light:6,fabric:7,water:8});
const profiles={
 explore:{stone:[.72,.69,.63],trim:[.70,.57,.36],glass:[.19,.28,.37],floor:[.71,.69,.65],wall:[.43,.40,.36],style:'palazzo'},
 create:{stone:[.42,.45,.48],trim:[.62,.65,.68],glass:[.17,.29,.34],floor:[.47,.45,.42],wall:[.29,.31,.34],style:'atelier'},
 intelligence:{stone:[.23,.27,.35],trim:[.48,.61,.72],glass:[.11,.22,.35],floor:[.29,.33,.41],wall:[.22,.25,.32],style:'observatory'},
 finance:{stone:[.59,.55,.49],trim:[.72,.57,.32],glass:[.14,.23,.29],floor:[.52,.51,.49],wall:[.31,.30,.29],style:'grand-hall'},
 workspace:{stone:[.62,.63,.57],trim:[.49,.53,.45],glass:[.20,.31,.29],floor:[.59,.51,.41],wall:[.39,.38,.34],style:'civic'},
 community:{stone:[.66,.61,.52],trim:[.55,.47,.29],glass:[.22,.34,.29],floor:[.59,.47,.34],wall:[.43,.39,.33],style:'garden'}
};
export function luxuryProfile(group){return profiles[group]||profiles.workspace}
export function materialColor(rgb,kind='stone'){
 const c=rgb.slice(0,3).map(v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0)));
 const id=MATERIAL[kind]||0;
 const props={1:[.77,0],2:[.27,.05],3:[.30,.82],4:[.12,.12],5:[.62,0],6:[.55,0],7:[.89,0],8:[.19,.08]}[id]||[.78,0];
 return Object.assign(c,{material:[id,...props]});
}
export function scaleMaterial(rgb,k){const c=rgb.map(v=>Math.max(0,Math.min(1,v*k)));return rgb.material?Object.assign(c,{material:rgb.material}):c}
const tint=(c,k)=>c.map(v=>Math.max(0,Math.min(1,v*k)));
const M=materialColor;
export function luxuryFinish(group,base){
 const p=luxuryProfile(group);
 return {...base,floor:M(p.floor,['workspace','community'].includes(group)?'wood':'marble'),wall:M(p.wall,'stone'),trim:M(p.trim,'metal'),light:M(base.light,'light')};
}
// Ornamentation uses the existing collision envelope, leaving entrances, signs,
// price screens and mural panels in the central facade bay unobstructed.
export function addLuxuryFacade(m,b){
 const {x,z,w,depth:d,height:h,shape}=b,p=luxuryProfile(b.group),stone=M(p.stone,'stone'),metal=M(p.trim,'metal'),glass=M(p.glass,'glass'),lamp=M([.94,.83,.62],'light');
 const front=z+d/2-.14,edge=w*.455,top=Math.max(4,h*.72),variant=[...b.id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7)%3;
 const classical=['museum','bank','campus','archives','vault','villa','parliament','arena'].includes(shape);
 for(const side of [-1,1]){
  const X=x+side*edge;
  m.box(X,.31,front,.55,.32,.24,stone);
  m.box(X,.63,front,classical?.31:.18,top-.94,.18,classical?stone:metal);
  m.box(X,top-.31,front,.55,.31,.28,metal);
  m.box(X,3.55,front,.20,.11,.24,lamp);
  for(let y=4.2;y<top-.7;y+=classical?2.45:1.75){
   m.box(X-side*.38,y,front-.05,.30,.80,.08,glass);
   m.box(X-side*.38,y-.07,front,.42,.055,.12,metal);
  }
  // Side elevations have ordered facade bays, not generic floating signs.
  for(let i=0;i<3;i++){
   const Z=z-d*.28+i*d*.28;
   m.box(X,.32,Z,.15,Math.min(top-1,4.4+variant*.4),.18,metal);
   for(let y=2.1;y<top-.55;y+=2.6){
    m.box(X+side*.045,y,Z,.07,.87,.80,glass);
    m.box(X+side*.08,y-.07,Z,.10,.055,1.04,metal);
   }
  }
  // Side cornices remain at x/z within the building footprint.
  m.box(X,top+.02,z,.24,.14,d*.88,stone);
  m.box(X,top+.17,z,.18,.055,d*.86,lamp);
 }
 if(classical){
  for(const s of [-1,1])m.box(x+s*w*.365,top-.08,front,.88,.17,.24,metal);
 }else{
  for(const s of [-1,1])m.box(x+s*w*.365,top-.08,front,.16,.75,.16,lamp);
 }
}
export function addLuxuryInterior(m,room,b){
 const p=luxuryProfile(b.group),trim=M(p.trim,'metal'),stone=M(p.stone,'stone'),lamp=M([.92,.82,.65],'light'),back=-room.depth/2,edge=room.width/2;
 // Flush geometric floor inlays and a shallow rear-wall cornice preserve the cutaway camera.
 for(const side of [-1,1]){
  const x=side*(edge-.38);
  m.box(x,.018,0,.045,.009,room.depth-.85,trim);
  m.box(x+side*-.12,.018,0,.025,.009,room.depth-.85,trim);
  m.box(side*(edge-.48),.58,back+.20,.24,room.height-.91,.19,stone);
  m.box(side*(edge-.48),room.height-.39,back+.25,.40,.09,.28,lamp);
 }
 for(const z of [-room.depth/2+.46,room.depth/2-.46])m.box(0,.018,z,room.width-.80,.045,.009,trim);
 m.box(0,room.height-.15,back+.21,room.width-.4,.11,.18,stone);
 m.box(0,room.height-.30,back+.34,room.width-.65,.035,.075,lamp);
}
// Eight bounded analytic shadow casters, used only near the ground in high/auto
// detail. This is a soft projected capsule approximation, not a shadow map.
export function shadowCasters(buildings,room,player){
 const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
 const values=new Float32Array(32);
 if(!valid(player))return values;
 const list=room?room.objects.map(o=>({x:o.x,z:o.z,r:Math.max(o.w,o.d)*.46,h:o.h})):buildings.map(b=>({x:b.x,z:b.z,r:Math.min(b.w,b.depth)*.48,h:b.height}));
 list.push({x:player.x,z:player.z,r:.29,h:1.72});
 const candidates=list.filter(p=>valid(p)&&Number.isFinite(p.r)&&p.r>0&&Number.isFinite(p.h)&&p.h>0&&Math.hypot(p.x-player.x,p.z-player.z)<(room?30:70)).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z)).slice(0,8);
 candidates.forEach((p,i)=>values.set([p.x,p.z,p.r,Math.min(35,p.h)],i*4));return values
}
