import {streetInformationKind,streetInformationContent} from './city-street-information.mjs';

const headings=Object.freeze({
 wallet:'WALLET / REPÈRES',status:'RÉSEAU / RELEVÉ',liquidity:'LIQUIDITÉ / REPÈRES',
 daily:'xARTISTS DAILY / ÉDITIONS',editions:'BIBLIOTHÈQUE / LECTURES',guide:'ACCUEIL / JOURNAL xORUS',
 ads:'MÉDIAS / JOURNAL xORUS',lia:'xORUS / JOURNAL PAPER',museum:'MUSÉE / CATALOGUE',
 academy:'ACADÉMIE / SFUMATO','collective-gallery':'GALERIE / CATALOGUE'
});
const displayKinds=new Set(['screen','panel','display']);
const counterKinds=new Set(['counter','desk','console']);
const cabinetKinds=new Set(['archive','rack','vault']);
const validObject=o=>o&&[o.x,o.z,o.w,o.h,o.d].every(Number.isFinite)&&o.w>=1.5&&o.h>=.65&&o.d>=.4;

// Reuse a real side display first. Where the only screen is behind the terminal,
// mount a small data plate on an existing side counter or cabinet; no floor prop.
export function interiorInformationPanel(b,room){
 // Bourse hall is the educational exchange terminal, not the outdoor price sign.
 const kind=b?.id==='trading'?'exchange':b?.id==='editions'&&room?.libraryScene?'library':streetInformationKind(b);
 if(!kind||!room||room.id!==b.id||room.zone!=='hall'||room.retail||room.archiveScene||room.materialScene)return null;
 const candidates=(room.objects||[]).filter(validObject),side=o=>Math.abs(o.x)>=3.4;
 const secondary=candidates.find(o=>side(o)&&displayKinds.has(o.kind));
 const support=(kind==='library'?candidates.find(o=>o.libraryRole==='reference'):null)||secondary||candidates.find(o=>side(o)&&counterKinds.has(o.kind))||candidates.find(o=>side(o)&&o.kind==='scanner')||candidates.find(o=>side(o)&&cabinetKinds.has(o.kind))||candidates.find(o=>displayKinds.has(o.kind));
 if(!support)return null;
 const o=support;
 let rect,mount=null;
 if(displayKinds.has(o.kind)){
  // Match appendRoomObject's existing glazed front; replace static lines only.
  rect={x:o.x,y:o.h*.39+.025,z:o.z+.191,w:o.w*.89-.045,h:o.h*.55-.05};
 }else if(counterKinds.has(o.kind)){
  // Supported on the actual countertop, entirely inside its collision footprint.
  const w=Math.min(2.35,o.w*.90),h=w/2,y=o.h+.09,z=o.z+o.d/2-.055;
  rect={x:o.x,y,z,w,h};mount={kind:'counter',object:o};
 }else if(o.kind==='scanner'){
  const w=Math.min(2.05,o.w*.84),h=w/2,y=Math.max(.10,(o.h-h)*.5);
  rect={x:o.x,y,z:o.z+o.d/2+.055,w,h};mount={kind:'cabinet',object:o};
 }else{
  // Flush information plaque on an existing cabinet (not a room door).
  const w=Math.min(2.05,o.w*.84),h=w/2,y=Math.max(.65,o.h*.43);
  rect={x:o.x,y,z:o.z+o.d/2+.102,w,h};mount={kind:'cabinet',object:o};
 }
 if(rect.y+rect.h>room.height-.15||rect.w<=1||rect.h<=.45)return null;
 // Keep secondary data displays clear of the actual wall-mounted service.
 if(room.wallScreen){const s=room.wallScreen;for(let x=rect.x-rect.w/2;x<=rect.x+rect.w/2+.01;x+=.12){const dx=x-s.face.x,dz=rect.z-s.face.z;const u=dx*s.tangent[0]+dz*s.tangent[1],v=dx*s.normal[0]+dz*s.normal[1];if(Math.abs(u)<s.width/2+.15&&Math.abs(v)<.45)return null;}}
 else {const terminalZ=room.terminal.z-1.6;if(Math.abs(rect.z-terminalZ)<.45&&Math.abs(rect.x)-rect.w/2<2.9)return null;}
 return {symbol:'module-'+b.id,street:kind,interiorData:true,rect,mount,buildingId:b.id};
}

export function addInteriorInformationMount(mesh,b,room,materialColor){
 const panel=interiorInformationPanel(b,room);
 if(!panel?.mount)return;
 const {rect:r,mount}=panel,metal=materialColor([.25,.25,.23],'metal'),dark=materialColor([.075,.095,.105],'metal');
 if(mount.kind==='counter'){
  // Both feet stay on the furniture; the screen rises above it.
  for(const s of [-1,1])mesh.box(r.x+s*r.w*.30,mount.object.h,r.z-.09,.09,.13,.16,metal);
 }
 mesh.box(r.x,r.y-.025,r.z-.045,r.w+.05,r.h+.05,.08,dark);
}
export function interiorInformationContent(panel,data,now=Date.now()){
 if(panel.buildingId==='trading'&&panel.street==='exchange'){
  // No quote, pool, route or wallet state is consumed here, even if the
  // separate publicly attributed price observation is present outside.
  return {heading:'xARTISTS EXCHANGE',lines:['Routes en recherche','Swap / pont / prêt distincts','Aucune transaction disponible'],
   caption:'MultiversX · autres réseaux en étude',source:'Lecture seule · aucune cotation d’échange',tone:'#79dbcf'};
 }
 const base=streetInformationContent(panel.street,data,now);
 return {...base,heading:headings[panel.buildingId]||base.heading,price:panel.street==='prices'};
}
