/** Original procedural architectural dressing for private, fictional sets. */
import {isWalkable,segmentWalkable} from './mission-campaign-core.mjs';
export const ARCH_STYLES=Object.freeze(['artisan','industrial','garden','heritage','metropolitan','modernist','mineral','mediterranean','futurist','domestic','civic','nomadic']);
export const ARCH_MOTIFS=Object.freeze(['arcade','ribbed','masonry','lattice','terrace','canopy','faceted','panelled','colonnade','linear','woven','courtyard']);
export const AMBIENCE_FAMILIES=Object.freeze(['coast','nature','city','interior','cavern','transit']);
const styles=new Set(ARCH_STYLES),motifs=new Set(ARCH_MOTIFS),ambiences=new Set(AMBIENCE_FAMILIES);
const text=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v);
export function validateLocationDesign(d){
 if(d===undefined)return undefined;
 if(!d||typeof d!=='object'||Array.isArray(d)||Object.keys(d).some(k=>!['style','motif','ambience','note'].includes(k))||!styles.has(d.style)||!motifs.has(d.motif)||!ambiences.has(d.ambience)||!text(d.note,180))throw Error('Direction architecturale invalide');
 return Object.freeze({...d});
}
const stylesColors={
 artisan:[[.62,.48,.32],[.27,.20,.14],[.75,.48,.25],[.38,.43,.41]],
 industrial:[[.40,.43,.45],[.19,.24,.27],[.61,.39,.22],[.30,.35,.37]],
 garden:[[.51,.60,.39],[.27,.38,.25],[.73,.67,.40],[.41,.48,.37]],
 heritage:[[.73,.66,.54],[.43,.34,.27],[.81,.59,.22],[.57,.54,.48]],
 metropolitan:[[.61,.59,.56],[.28,.32,.36],[.66,.35,.26],[.39,.42,.45]],
 modernist:[[.74,.72,.68],[.28,.32,.34],[.25,.51,.55],[.50,.54,.56]],
 mineral:[[.47,.43,.39],[.25,.27,.30],[.70,.57,.40],[.42,.39,.36]],
 mediterranean:[[.84,.77,.61],[.33,.46,.48],[.18,.54,.58],[.72,.60,.44]],
 futurist:[[.49,.57,.61],[.16,.22,.30],[.24,.74,.78],[.35,.43,.48]],
 domestic:[[.76,.66,.54],[.44,.32,.24],[.64,.33,.32],[.54,.48,.40]],
 civic:[[.76,.73,.65],[.40,.38,.34],[.65,.50,.27],[.55,.55,.53]],
 nomadic:[[.73,.60,.44],[.39,.30,.23],[.76,.40,.25],[.56,.46,.35]]
};
export const ARCH_MATERIALS=Object.freeze(Object.fromEntries([
 ...Object.entries(stylesColors).flatMap(([style,colors])=>colors.map((color,i)=>['arch-'+style+'-'+['main','trim','accent','floor'][i],{color:Object.freeze(color)}])),
 ['arch-dark',{color:Object.freeze([.12,.15,.17])}],['arch-brass',{color:Object.freeze([.78,.57,.24])}],['arch-light',{color:Object.freeze([.95,.85,.67])}],['arch-ceramic',{color:Object.freeze([.78,.78,.70])}],['arch-glass',{color:Object.freeze([.31,.53,.62])}],['arch-mortar',{color:Object.freeze([.42,.43,.38])}],['arch-water',{color:Object.freeze([.18,.43,.52])}],['arch-blue',{color:Object.freeze([.24,.43,.62])}],['arch-leaf',{color:Object.freeze([.24,.45,.26])}],['arch-leaf-light',{color:Object.freeze([.45,.60,.29])}]
].map(([k,v])=>[k,Object.freeze(v)])));
const interior=new Set(['workshop','shelter','chapel','civic','assembly','apartment','market','lab','transit','medical','airport','office','studio','court','hall']);
/** Adds built details while keeping the main passage and authored gameplay landmarks intact. */
export function enrichLocationArchitecture(scene,loc){
 if(!loc.design)return scene;
 const d=loc.design,v=loc.variant,style=d.style,motif=d.motif,k=kind=>'arch-'+style+'-'+kind,main=k('main'),trim=k('trim'),accent=k('accent'),floor=k('floor');
 const recolor={plaster:main,concrete:main,stone:main,brick:trim,wood:trim,woodlight:main,floor,marble:floor,steel:trim};
 const objects=scene.objects.map(o=>({...o,material:recolor[o.material]||o.material}));
 const start=objects.length;
 const put=(shape,x,y,z,w,h,depth,material,solid=false,rotation=0)=>objects.push({id:'arch-'+(objects.length-start),shape,center:[x,y,z],size:[w,h,depth],material,solid,rotation});
 const box=(x,y,z,w,h,depth,m,solid=false,rotation=0)=>put('box',x,y,z,w,h,depth,m,solid,rotation);
 const col=(x,z,r,h,m=trim,y=h/2,solid=true)=>put('cylinder',x,y,z,r,h,r,m,solid);
 const round=(x,y,z,w,h,l,m=accent)=>put('sphere',x,y,z,w,h,l,m,false);
 const arch=(x,y,z,w,h,depth,m=main,rot=0)=>put('arch',x,y,z,w,h,depth,m,false,rot);
 const sides=(fn,zs=[-12,-6,0,6,12])=>{for(const s of [-1,1])zs.forEach((z,i)=>fn(s,z,i));};
 const panel=(x,y,z,w,h,depth,m=accent)=>{box(x,y,z,w,h,depth,trim);box(x,y,z,w*.85,h*.82,depth*1.12,m)};
 const flower=(x,z,i=0)=>{col(x,z,.42,.40,trim,.2,true);round(x,.53,z,.68,.66,.68,i%2?'arch-leaf':'arch-leaf-light');for(let j=0;j<3;j++)round(x+.18*Math.cos(j*2.09),.78,z+.18*Math.sin(j*2.09),.17,.17,.17,accent)};
 const column=(x,z,h=3.1,m=main)=>{box(x,.12,z,.70,.24,.70,trim,true);col(x,z,.41,h,m,h/2,true);box(x,h,z,.69,.19,.69,trim,true);box(x,h+.13,z,.59,.1,.59,accent)};
 const railing=(x,z,length,material=trim)=>{box(x,.88,z,.09,.10,length,material,true);box(x,.28,z,.07,.07,length,material);for(let n=-length/2;n<=length/2+.1;n+=1.2)box(x,.46,z+n,.12,.92,.12,material,true)};
 const tiles=(width=6,step=2.2)=>{for(let z=-14;z<15;z+=step){for(const x of [-width/2,width/2])box(x,.012,z,.1,.02,step*.94,accent);if(motif==='masonry'||motif==='panelled'||motif==='colonnade')box(0,.014,z,width,.018,.055,trim);else if(motif==='lattice'||motif==='woven'){box(0,.016,z,1.35,.02,.08,accent,false,.65);box(0,.016,z,1.35,.02,.08,trim,false,-.65)}}};
 if(interior.has(loc.archetype)){
  // Architectural wall articulation, floor inlay and overhead structure.
  for(const s of [-1,1]){box(s*11.52,.25,0,.16,.50,31,trim);box(s*11.50,3.8,0,.23,.20,31,accent);box(s*11.48,1.04,0,.14,.08,31,main);}
  sides((s,z,i)=>{
   box(s*11.35,2.1,z,.35,4.05,.30,trim);
   if(motif==='arcade'||motif==='colonnade'){arch(s*11.25,2.75,z,3.4,1.48,.24,main,Math.PI/2);box(s*11.26,1.25,z-1.6,.24,2.4,.15,main);box(s*11.26,1.25,z+1.6,.24,2.4,.15,main)}
   else{panel(s*11.48,2.37,z,.12,1.56,2.65,i%2?main:accent);for(let j=0;j<3;j++)box(s*11.28,2.36,z-.82+j*.82,.08,1.38,.065,trim)}
  });
  for(let z=-12;z<=12;z+=6){box(0,4.1,z,22,.20,.36,trim);box(0,3.91,z,3.2,.09,.23,'arch-light')}
  // Patterned trim in the walking corridor, kept level with the ground.
  tiles(motif==='colonnade'?4.3:5.8,motif==='linear'?3:2.1);
  if(['ribbed','linear','lattice'].includes(motif))for(let z=-13;z<14;z+=2.6){box(-3.2,3.82,z,6.6,.09,.10,accent);box(3.2,3.82,z,6.6,.09,.10,accent)}
  if(['arcade','colonnade','courtyard'].includes(motif)){
   for(const z of [-5,7]){column(-3.9,z,2.5);column(3.9,z,2.5);arch(0,3.03,z,8.4,1.5,.34,main)}
  }
 }
 switch(loc.archetype){
  case 'street':
   for(const s of [-1,1])for(let i=0;i<5;i++){
    const z=-12+i*6,h=4+((i+v)%4)*1.3,face=s*8.15;
    box(face,.16,z,.25,.32,5.25,trim);
    for(let y=1;y<h-.6;y+=1.65){box(face,y,z,.22,.08,3.3,trim);box(face,y+.5,z,.23,.13,3.2,main);for(const q of [-1.56,0,1.56])box(face,y+.09,z+q,.19,1.0,.11,trim)}
    box(face,h-.17,z,.35,.25,5.4,accent);box(face,1.15,z+2.10,.23,2.2,.75,trim);box(face,.99,z+2.1,.26,1.68,.54,main);
    if(['arcade','heritage','mediterranean'].includes(motif)||style==='heritage'){arch(s*7.98,2.1,z,2.3,.85,.18,accent,Math.PI/2);box(s*7.98,1.05,z-1.05,.22,2.1,.12,trim);box(s*7.98,1.05,z+1.05,.22,2.1,.12,trim)}
    if(i%2===v%2){box(s*7.3,2.5,z,.9,.16,3.3,accent);box(s*6.92,2.45,z,.1,.22,3.3,trim);for(let j=0;j<4;j++)box(s*6.86,2.83,z-1.2+j*.8,.08,.56,.08,trim)}
    box(s*3.9,.05,z,.20,.10,5.8,main);col(s*4.4,z+.9,.16,.84,trim,.42,true);round(s*4.4,.86,z+.9,.24,.18,.24,'arch-brass');
   }tiles(5.8,2.6);break;
  case 'garden':
   sides((s,z,i)=>{flower(s*3.9,z+.35,i);box(s*7,.16,z,2.9,.32,2.25,trim,true);for(let n=0;n<3;n++)round(s*7+.72*(n-1),.6,z,.9,.85,.92,n%2?'arch-leaf':'arch-leaf-light')});
   for(const z of [-7,6]){column(-3.9,z,2.35);column(3.9,z,2.35);for(let j=0;j<5;j++)box(0,2.49,z-.85+j*.43,8.4,.10,.10,trim);box(0,2.53,z,8.4,.13,1.8,accent,false)}
   tiles(3.5,2.2);break;
  case 'workshop':
   sides((s,z,i)=>{box(s*10.45,1.7,z,.38,1.6,2.8,trim,true);for(let j=0;j<3;j++){box(s*10.15,.88+j*.55,z,.55,.10,2.8,main);round(s*10.02,1.1+j*.55,z-.6+j*.61,.35,.42,.35,accent)}box(s*5.3,1.38,z+.56,.8,.20,.45,trim);round(s*5.45,1.66,z+.56,.34,.37,.31,'arch-ceramic');box(s*4.3,.10,z+1.7,1.3,.20,1.3,main,true)});
   box(-6,2.7,-14,5.4,.15,1.8,main);box(6,2.7,-14,5.4,.15,1.8,trim);break;
  case 'shelter':
   for(const s of [-1,1]){box(s*10.6,3.22,0,.44,.44,30,trim);for(let z=-12;z<=12;z+=4){box(s*10.6,3.22,z,.62,.60,.21,accent);box(s*10.3,2.34,z,.15,.72,1.55,trim);for(let j=0;j<5;j++)box(s*10.19,2.08+j*.11,z,.13,.055,1.41,main)}}
   sides((s,z,i)=>{box(s*5.1,.2,z,1.2,.4,.85,trim,true);box(s*5.1,.44,z,1.05,.08,.72,accent)});break;
  case 'chapel':
   sides((s,z)=>{column(s*8.8,z,3.45);arch(s*10.9,2.65,z,3.4,1.6,.20,'arch-glass',Math.PI/2);box(s*5.3,.78,z+.08,1.8,.12,.16,accent)});
   for(const z of [-6,2,10])arch(0,3.1,z,13.8,1.6,.25,main);box(0,.05,-11,3.4,.08,3.4,accent);break;
  case 'civic':case 'court':case 'assembly':case 'hall':case 'office':
   sides((s,z,i)=>{column(s*9.5,z,3.35);box(s*4.5,.66,z+.46,.17,1.32,.19,trim,true);box(s*5.8,1.35,z+.46,2.6,.12,.16,accent);panel(s*11.3,2.18,z,.14,1.15,2.1,main)});
   for(const x of [-6,-3.6,3.6,6])column(x,-13,2.8);box(0,3.75,-14.5,20,.18,.42,trim);box(0,.04,-10,5.8,.05,2.3,accent);break;
  case 'apartment':
   sides((s,z,i)=>{box(s*6,.025,z,2.55,.04,2.7,i%2?accent:floor);panel(s*11.25,2.37,z,.16,1.40,2.3,i%2?'arch-glass':accent);box(s*6.0,1.14,z-1.7,.74,.12,.63,main);for(let j=0;j<4;j++)box(s*6.0-.27+j*.18,1.35,z-1.7,.12,.36,.48,j%2?trim:accent);flower(s*4.4,z+1.1,i)},[-9,-1,8]);break;
  case 'roof':
   for(const s of [-1,1]){railing(s*11.45,0,30,trim);for(let i=0;i<6;i++){const z=-13+i*5.2,h=5+((i+v)*3%7);box(s*(15.9+(i%2)*2),h/2,z,3.6,h,4.2,i%2?main:trim);for(let y=1.2;y<h-.35;y+=1.35)box(s*(14.0+(i%2)*2),y,z,.12,.72,3.2,'arch-glass');box(s*10,.07,z,1.3,.14,.55,accent)}}tiles(5,2.7);break;
  case 'desert':case 'mountain':case 'cave':
   sides((s,z,i)=>{
    const x=s*(7.2+i%2);
    for(let j=0;j<3;j++){put('boulder',x+s*(j*.9),.80+j*.77,z+(j-.9)*1.12,2.6+j*.7,1.65+j*.9,2.8+j*.66,j%2?main:trim,j===0,(i+v+j)*.31)}
    if(loc.archetype==='cave'){for(let j=0;j<3;j++)put('stalactite',s*(4.4+j*.95),3.7+.35*j,z+.5*j,.75+.27*j,1.75+.27*j,.7,main,false);box(s*10.35,1.15,z,.14,.09,2.9,accent);box(s*10.3,2.2,z,.17,.11,3.2,trim)}
    else if(loc.archetype==='mountain'){put('cone',s*(10.3+i%2),4.6,z,5.8,9.3,5.1,main,false);put('cone',s*(10.3+i%2),7.7,z,3.0,3.1,2.7,'snow',false)}
    else{put('boulder',s*10.2,.45,z,4.4,1.1,5.6,main,false,(i+v)*.45);for(let j=0;j<3;j++)round(s*4.3+j*.26,.13,z-.3+j*.23,.45,.26,.38,trim)}
   });
   if(loc.archetype==='cave'&&['arcade','colonnade','masonry'].includes(motif)){for(const z of [-5,7]){column(-4.05,z,2.5);column(4.05,z,2.5);arch(0,3.0,z,9,1.6,.48,main)}}
   break;
  case 'coast':
   for(let z=-14;z<=14;z+=2.2){box(-3.5,.02,z,1.3,.04,2.12,main);box(5.4,.075,z,2.0,.035,.15,'arch-light');box(7.7,.045,z+.6,2.4,.025,.10,'arch-water');put('boulder',-8.5,.75,z,2.6,1.5,2.25,trim,true,v*.2)}
   railing(4.1,0,28,trim);for(const z of [-9,0,9]){box(-4.6,.36,z,1.2,.72,1.1,main,true);box(-4.6,.79,z,1.3,.14,1.20,accent)}
   tiles(3.2,2.6);break;
  case 'market':
   sides((s,z,i)=>{box(s*6.5,2.70,z,4.3,.15,3.6,accent);for(let j=0;j<5;j++)box(s*6.5-1.85+j*.9,2.79,z,.34,.055,3.4,main);for(const x of [s*4.35,s*8.65])col(x,z-1.5,.15,2.7,trim,1.35,true);for(let j=0;j<4;j++)round(s*6.4-.8+j*.52,1.52,z,.35,.35,.35,j%2?accent:main)});
   break;
  case 'camp':
   sides((s,z,i)=>{box(s*7,.08,z,4.8,.16,4.65,trim,true);col(s*4.4,z-1.6,.17,2.25,trim,1.12,true);col(s*9.2,z-1.6,.17,2.25,trim,1.12,true);box(s*6.8,2.27,z-1.5,5,.12,2.6,accent);box(s*4.5,.25,z+1.5,1.05,.5,1,main,true)});
   break;
  case 'lab':case 'medical':
   sides((s,z,i)=>{box(s*10.4,2.9,z,.35,.6,3.6,trim);box(s*10.15,2.9,z,.12,.12,3.1,'arch-light');box(s*6.0,1.05,z+.88,1.7,.26,.39,main);for(let j=0;j<4;j++)box(s*6.0-.6+j*.4,1.25,z+.88,.20,.16,.27,j%2?'arch-blue':'arch-ceramic');panel(s*11.25,2.3,z,.14,1.25,2.45,'arch-glass')});
   break;
  case 'transit':case 'airport':
   sides((s,z,i)=>{column(s*9.3,z,3.35);box(s*5.0,.55,z+.48,1.9,.15,.18,trim);box(s*5.0,2.65,z,2.6,.60,.18,trim);box(s*5.0,2.67,z+.104,2.25,.42,.05,'arch-glass');for(let j=0;j<5;j++)box(s*5.0-.87+j*.43,2.70,z+.145,.21,.08,.02,j%2?'arch-light':accent)});
   for(let z=-14;z<=14;z+=2.3)for(const s of [-1,1])box(s*3.3,.02,z,.18,.03,2.05,accent);break;
  case 'studio':
   sides((s,z,i)=>{box(s*10.5,2,z,.38,2.5,3.6,trim,true);for(let j=0;j<8;j++)box(s*10.25,2,z-1.52+j*.43,.18,2.3,.16,j%2?main:accent);box(s*6.0,1.44,z-.5,1.7,.75,.19,trim);box(s*6.0,1.46,z-.38,1.53,.61,.05,'arch-glass')});
   break;
  default:break;
 }
 // Motif variations visibly differentiate repeated archetypes. Every entrance stays unobstructed.
 if(motif==='faceted')for(const s of [-1,1])for(let z=-12;z<=12;z+=6)put('pyramid',s*4.2,.62,z,.7,1.24,.7,accent,true,.45);
 if(motif==='woven')for(const s of [-1,1])for(let z=-12;z<=12;z+=4)box(s*3.4,.025,z,.55,.035,3.7,accent);
 const out={...scene,objects,architecture:{style,motif,added:objects.length-start}};
 if(objects.length>5000||!isWalkable(out,0,-9)||!segmentWalkable(out,[0,12],[0,-9],.26))throw Error('Habillage architectural bloque le parcours');
 return out;
}
