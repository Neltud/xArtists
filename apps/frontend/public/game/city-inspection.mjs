import {cityAssetForKind,cityAssetScale} from './city-assets.mjs';
// Local museum-style inspection and marker projection. No changes to player position,
// wallet, ownership or service permissions.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function inspectionSubject(room,station){
 if(!room||!station||typeof station.id!=='string')return null
 const prefix=room.zone&&room.zone!=='hall'?room.id+':'+room.zone:room.id
 const match=/^([a-z0-9-]+(?::(?:wing|upper))?|museum:(?:modern|cabinet)):([0-2])$/.exec(station.id)
 if(!match||match[1]!==prefix)return null
 const object=room.objects[Number(match[2])]
 if(!object||![object.x,object.z,object.w,object.h,object.d].every(Number.isFinite))return null
 const asset=cityAssetForKind(object.kind),scale=cityAssetScale(object)
 return {id:station.id,label:station.label,kind:object.kind,center:[object.x,asset?object.h+.08+scale*.48:Math.max(.5,object.h*.72),object.z],size:asset?scale:Math.max(object.w,object.h,object.d)}
}
const descriptions=Object.freeze({
 'lab-eagle-maquette':'R-01 · Maquette artistique numérique non opérationnelle. Explore les formes assemblées et éclatées, les matériaux représentés et les concepts de poids, portance, traînée et énergie. Aucun appareil fabriqué ou apte au vol, aucune performance démontrée ni plan de construction.',
 'lab-reliefoscope':'LUMEN-01 : tourne un relief original de 45° et compare trois éclairages. Le banc est un prototype pédagogique numérique, sans appareil fabriqué, mesure calibrée, scan métrique ou NFT.',
 'material-confluence':'Sculpture originale de médiation : le marbre poli révèle veines et lumière, mais la taille doit préserver les zones fines. Ce volume est une création fictive du jeu.',
 'material-prism':'Étude originale de facettes : les angles et surfaces polies modifient la perception des couleurs. Le matériau du jeu est une approximation visuelle, pas une mesure optique.',
 'material-patina':'Relief original de médiation : la patine du bronze évolue avec son environnement, et la conservation cherche à documenter plutôt qu’à effacer ces traces.',
 'archive-manuscript':'Manuscrit d’étude original : les supports écrits transmettent et préservent les connaissances entre générations. Aucun manuscrit historique authentique n’est revendiqué.',
 'archive-armillary':'Instrument d’étude original inspiré des sphères armillaires : les anneaux représentent les grands cercles célestes. Ce décor ne fournit pas de mesure astronomique réelle.',
 'archive-ceramic':'Céramique originale de médiation : la conservation documente les matériaux, les gestes et les usages. Ce modèle n’est pas un objet archéologique authentifié.',
 archive:'Consulte les documents et leurs références. Une archive de jeu ne constitue pas une preuve de provenance.',
 rack:'Observe la structure du système. Les voyants sont décoratifs et ne représentent pas des données réseau.',
 vault:'Ce coffre est symbolique. Aucun actif, secret ou fonds ne se trouve dans ce décor.',
 screen:'Cet écran illustre le lieu. Le terminal vert ouvre le service réel.',
 panel:'Ce panneau présente un repère pédagogique lié au module.',
 display:'Observe la présentation de l’objet et les informations qui l’accompagnent.',
 easel:'Examine le support de création. Le Studio réel est accessible au terminal.',
 globe:'Cette maquette représente un espace conceptuel, pas des données géographiques en temps réel.',
 sculpture:'Sculpture procédurale originale du décor. Elle n’est pas une œuvre NFT mise en vente.',
 model:'Cette maquette illustre une forme ou une architecture. Elle n’est pas un modèle certifié.',
 scanner:'Ce dispositif est symbolique. Il ne collecte ni image ni donnée personnelle.',
 press:'Cette presse représente la fabrication éditoriale. Elle ne publie aucun contenu.',
 bench:'Un espace de rencontre et d’observation du lieu.',
 lounge:'Un espace d’accueil et de discussion du quartier.',
 vitrine:'La vitrine contient un objet procédural. Les collections réelles sont dans le service du lieu.',
 console:'Cette console est un repère de visite, pas une commande opérationnelle.',
 desk:'Ce bureau représente un point d’information. Aucun traitement réel ne se déclenche ici.',
 stall:'Ce stand est un décor. Les offres réelles doivent être consultées dans le module.',
 podium:'Cette tribune représente un espace de présentation ou de débat.'
})
export const inspectionDescription=kind=>descriptions[kind]||'Repère de visite original. Le service réel reste accessible depuis le terminal vert.'
export function inspectionPose(player,subject,zoom=1,aspect=1.6){
 if(!player||!subject||![player.x,player.z,...subject.center,subject.size].every(Number.isFinite))return null
 const eye=[player.x,1.58,player.z],center=subject.center.slice()
 const distance=Math.hypot(...center.map((v,i)=>v-eye[i]))
 if(distance<.1)return null
 const fit=Math.atan2(subject.size*.74,Math.max(.25,distance))*2
 const factor=clamp(Number.isFinite(zoom)?zoom:1,.7,1.6)
 const fov=clamp(fit/Math.min(1,Math.max(.55,aspect))/factor,Math.PI/7,Math.PI*.53)
 return {eye,center,fov}
}
export function projectMarker(point,view,projection,width,height,active=false){
 if(!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite)||!(width>0&&height>0))return null
 const mul=(m,v)=>[0,1,2,3].map(i=>m[i]*v[0]+m[i+4]*v[1]+m[i+8]*v[2]+m[i+12]*v[3])
 const q=mul(projection,mul(view,[...point,1]))
 if(!q.every(Number.isFinite)||q[3]<=.01)return null
 const [x,y,z]=q.map(v=>v/q[3])
 if(Math.abs(z)>1)return null
 // At arm's length the interaction anchor can rise above the first-person
 // view. Pin only the active prompt, preserving the bearing to the anchor.
 const extent=Math.max(Math.abs(x),Math.abs(y))
 if(extent>1){
  if(!active)return null
  const arrow=Math.abs(x)>Math.abs(y)?(x>0?'→':'←'):(y>0?'↑':'↓')
  return {x:(x/extent*.5+.5)*width,y:(.5-y/extent*.5)*height,depth:q[3],arrow}
 }
 return {x:(x*.5+.5)*width,y:(.5-y*.5)*height,depth:q[3]}
}
// Deterministic screen-space decluttering: active markers take precedence.
export function layoutMarkers(markers,width,height){
 const placed=[]
 for(const m of [...markers].sort((a,b)=>Number(b.active)-Number(a.active)||a.depth-b.depth)){
  const w=Math.min(width-12,Math.max(1,m.width)),h=m.height
  if(w<=0||h<=0||height<h+12)continue
  const x=clamp(m.x-w/2,6,width-w-6),y=clamp(m.y-h-8,6,height-h-6)
  if(placed.some(p=>x<p.x+p.width+4&&x+w+4>p.x&&y<p.y+p.height+4&&y+h+4>p.y))continue
  placed.push({...m,x,y,width:w,height:h})
 }
 return placed
}

// Keep spatial labels subordinate to the playable view. Near interaction text
// remains complete in the accessible action bar; remote labels are optional.
export function compactRoomMarkers(markers,player,width,scale,measure){
 if(!Number.isFinite(width)||width<=24||!Number.isFinite(scale)||scale<=0||typeof measure!=='function')return [];
 const compact=width/scale<=900,maxWidth=Math.min(width*.42, (compact?166:224)*scale),pad=18*scale;
 const candidates=markers.map(m=>({...m,distance:Math.hypot(m.worldX-player.x,m.worldZ-player.z)})).filter(m=>Number.isFinite(m.distance)).sort((a,b)=>Number(b.active)-Number(a.active)||a.distance-b.distance||a.depth-b.depth);
 const near=candidates.filter(m=>m.active||m.distance<=(compact?6:10));
 return (near.length?near:candidates.slice(0,1)).slice(0,compact?3:5).map(m=>{
  const budget=Math.max(1,maxWidth-pad);let text=m.text;const chars=Array.from(text);
  if(measure(text)>budget){while(chars.length&&measure(chars.join('')+'…')>budget)chars.pop();text=chars.join('')+'…';if(measure(text)>budget)text='';}
  return {...m,text,width:Math.min(maxWidth,Math.max(pad,measure(text)+pad))};
 }).filter(m=>m.text);
}

// The immersive HUD needs no remote fallback card: actual active actions win,
// otherwise one genuinely nearby label at most. Keep map/interaction authority.
export function immersiveRoomMarkers(markers,player,width,scale,measure){
 const near=markers.filter(m=>m.active||Math.hypot(m.worldX-player.x,m.worldZ-player.z)<=2.8);
 return compactRoomMarkers(near,player,width,scale,measure).slice(0,1);
}

/** Fit the actual isolated mesh's bounding sphere, without walls or NPCs. */
export function isolatedInspectionPose(bounds,zoom=1,aspect=1.6){
 if(!bounds||!Array.isArray(bounds.lo)||!Array.isArray(bounds.hi)||bounds.lo.length!==3||bounds.hi.length!==3||![...bounds.lo,...bounds.hi,aspect].every(Number.isFinite)||aspect<=0||bounds.hi.some((v,i)=>v<bounds.lo[i]))return null;
 const center=bounds.lo.map((v,i)=>(v+bounds.hi[i])/2),radius=Math.max(.005,Math.hypot(...bounds.hi.map((v,i)=>(v-bounds.lo[i])/2)));
 // Keep the entire bounding sphere inside the narrower view, even on a phone.
 // Small tools no longer inherit a 15 cm radius floor / 25 cm camera gap.
 // The world near plane is .1 m: retain .12 m clearance and narrow the lens
 // rather than moving through the surface when inspecting very small objects.
 const fraction=clamp(.72*clamp(Number.isFinite(zoom)?zoom:1,.7,1.6),.48,.93),narrow=Math.min(1,aspect),limit=Math.atan(Math.tan(Math.PI/6)*narrow*fraction);
 const distance=Math.max(radius+.12,radius/Math.sin(limit)),angular=Math.asin(radius/distance);
 const fov=Math.max(Math.PI/30,Math.min(Math.PI/3,2*Math.atan(Math.tan(angular)/(narrow*fraction))));
 const az=.55,tilt=.20,eye=[center[0]+distance*Math.sin(az)*Math.cos(tilt),center[1]+distance*Math.sin(tilt),center[2]+distance*Math.cos(az)*Math.cos(tilt)];
 return {eye,center,fov};
}
