// Permanent, read-only exterior wayfinding. These are unsigned visual placeholders,
// not ad inventory, partner announcements, offers, exclusivity or payment endpoints.
const districtNames=Object.freeze({explore:'ART & CULTURE',create:'CRÉATION',intelligence:'INTELLIGENCE',finance:'FINANCE',workspace:'SERVICES CIVIQUES',community:'COMMUNAUTÉ'});
// Fixed high-contrast place palettes. The market screen uses an unlit texture,
// so the same foreground/background contrast holds at noon and midnight.
const palette=(background,accent)=>Object.freeze({background,accent,name:'#fff7ed',caption:'#e8edf5'});
export const plaquePalettes=Object.freeze({
 explore:palette('#221631','#e4caff'),
 create:palette('#2e1a20','#ffcbb3'),
 intelligence:palette('#101f31','#b8e4ff'),
 finance:palette('#22261a','#e8f4aa'),
 workspace:palette('#132b29','#a9f4dc'),
 community:palette('#302219','#ffdaa5'),
 neutral:palette('#10242b','#e9d4a3')
});
export function plaquePalette(group){return Object.hasOwn(plaquePalettes,group)?plaquePalettes[group]:plaquePalettes.neutral;}
export function plaqueRect(b){
 const W=Math.min(2.40,b.w*.30);
 return {x:b.x-b.w*.27,y:1.79,z:b.z+b.depth*.5+.11+.091,w:W-.13,h:.76,facing:1};
}
export function adRectangles(b){
 if(b.id!=='ads')return [];
 // Above the pedestrian clearance envelope; independent of existing opposite journal panels.
 // Existing building footprint and doors remain unchanged. Two boards, two orientations.
 const w=4.2,h=2.1;
 return [1,-1].map(facing=>({x:b.x-facing*3.65,y:3.02,z:b.z+facing*(b.depth*.5+1.63),w,h,facing}));
}
export function plaqueContent(b,description){
 // The caller supplies only the existing localized editorial catalogue; no feed,
 // price, wallet state or external text is requested by the physical sign.
 return Object.freeze({kind:'wayfinding',group:b.group||'neutral',name:description?.name||b.name,subtitle:description?.subtitle||districtNames[b.group]||'COMMERCE & CULTURE',caption:description?.caption||'REPÈRE DU LIEU · INFORMATIONS'});
}
export const placeholderContent=Object.freeze({kind:'ad-placeholder',name:'VOTRE ANNONCE ICI',subtitle:'ESPACE PUBLICITAIRE · MAQUETTE',caption:'Aucun annonceur · Aucune réservation'});
export function exteriorSignagePanels(buildings,shops,eye,describe=null){
 if(!Array.isArray(eye)||!eye.every(Number.isFinite))return [];
 // Reject by distance and facing before allocating plaque content. Cache the
 // squared distance per visible candidate; no repeated square roots in sort.
 const visible=[];
 function take(panel){
  const {rect}=panel,dx=eye[0]-rect.x,dz=eye[2]-rect.z,d2=dx*dx+dz*dz;
  if(dz*rect.facing>0&&d2<36*36)visible.push({...panel,d2});
 }
 for(const group of [buildings,shops])for(const b of group){
  if(b.id==='venues')continue;
  take({symbol:'sign-place-'+b.id,rect:plaqueRect(b),place:b});
  for(const [i,rect] of adRectangles(b).entries())take({symbol:'sign-placeholder-'+i,rect,signage:placeholderContent});
 }
 return visible.sort((a,b)=>a.d2-b.d2).slice(0,8).map(({place,d2,...panel})=>place?{...panel,signage:plaqueContent(place,describe?.(place))}:panel);
}
export function addAdvertisingMounts(m,b,M,signPixels){
 for(const r of adRectangles(b)){
  const s=r.facing,dark=M([.055,.075,.09],'metal'),metal=M([.61,.48,.28],'metal'),ink=M([.91,.86,.72],'light');
  const wallZ=b.z+s*b.depth*.5;
  for(const side of [-1,1])m.box(r.x+side*r.w*.34,r.y+.42,(r.z+wallZ)/2-s*.045,.13,.18,Math.abs(r.z-wallZ)-.09,metal);
  m.box(r.x,r.y-.055,r.z-s*.105,r.w+.14,r.h+.11,.15,dark);
  for(const side of [-1,1]){
   m.box(r.x+side*(r.w/2+.033),r.y-.03,r.z-s*.025,.055,r.h+.06,.09,metal);
   m.box(r.x,r.y+(side===1?r.h:.0)-.025,r.z-s*.025,r.w+.10,.055,.09,metal);
  }
  // The actual 3D fallback contains the complete placeholder, not a blank/black panel.
  for(const [text,py,limit] of [['MAQUETTE',r.y+1.96,.04],['VOTRE',r.y+1.55,.105],['ANNONCE',r.y+.98,.105],['ICI',r.y+.42,.10]]){
   const {width,pixels}=signPixels(text),unit=Math.min(limit,(r.w-.2)/width),pz=r.z-s*.018;
   for(const [col,row] of pixels){
    const x=r.x+s*(col-(width-1)/2)*unit,y=py+(2-row)*unit,v=unit*.43;
    m.quad([x-s*v,y-v,pz],[x+s*v,y-v,pz],[x+s*v,y+v,pz],[x-s*v,y+v,pz],ink);
   }
  }
 }
}
function fitted(ctx,text,y,size,color,weight='bold',max=462){
 ctx.font=weight+' '+size+'px sans-serif';while(ctx.measureText(text).width>max&&size>15){size--;ctx.font=weight+' '+size+'px sans-serif';}
 ctx.fillStyle=color;ctx.fillText(text,256,y,max);
}
export function drawExteriorSignage(ctx,content){
 // 512x256 physical sign texture; no image/network dependencies or text from untrusted ads.
 const theme=plaquePalette(content.group);
 ctx.clearRect(0,0,512,256);ctx.fillStyle=theme.background;ctx.fillRect(0,0,512,256);
 ctx.fillStyle=theme.accent;ctx.fillRect(0,0,512,7);ctx.fillRect(0,249,512,7);
 ctx.strokeStyle='#4b5e5e';ctx.lineWidth=1;ctx.strokeRect(13,13,486,230);
 ctx.textAlign='center';ctx.textBaseline='middle';
 fitted(ctx,content.subtitle,42,20,theme.accent,'bold');
 ctx.fillStyle=theme.accent;ctx.fillRect(214,64,84,2);
 if(content.kind==='ad-placeholder'){
  fitted(ctx,'VOTRE ANNONCE',112,47,theme.name,'bold');fitted(ctx,'ICI',166,47,theme.name,'bold');
 }else{
  // Preserve the real full place name. Greedy two-line split at spaces if needed.
  ctx.font='bold 35px sans-serif';
  let lines=[content.name];if(ctx.measureText(content.name).width>440){const words=content.name.includes(' ')?content.name.split(' '):Array.from(content.name);let best=1,score=Infinity;for(let i=1;i<words.length;i++){const sep=content.name.includes(' ')?' ':'';const a=ctx.measureText(words.slice(0,i).join(sep)).width,b=ctx.measureText(words.slice(i).join(sep)).width;if(Math.max(a,b)<score){score=Math.max(a,b);best=i;}}const sep=content.name.includes(' ')?' ':'';lines=[words.slice(0,best).join(sep),words.slice(best).join(sep)].filter(Boolean);}
  lines.forEach((text,i)=>fitted(ctx,text,lines.length===1?125:105+i*46,41,theme.name,'bold'));
 }
 fitted(ctx,content.caption,213,21,theme.caption,'bold');
}
