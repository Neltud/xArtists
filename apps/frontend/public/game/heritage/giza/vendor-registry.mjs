// Original fictional modern crafts. This is a purely local visit/examine system;
// it does not represent merchants, real goods, sellers, prices, or commerce.
const deepFreeze=o=>{for(const v of Object.values(o))if(v&&typeof v==='object'&&!Object.isFrozen(v))deepFreeze(v);return Object.freeze(o)};
export const VENDOR_STATES=deepFreeze({
  giza:{site:'giza',id:'giza-atelier-fictif',portalPath:'/game/heritage/giza/',ready:true,displayName:'Karim · artisan contemporain fictif',position:{x:164,z:-117,yaw:-Math.PI/2},visualFootprint:{width:4.9,depth:3.9},collision:{w:2.28,d:2.78},actorLocal:{x:.7,z:3.0},visitRadius:2.8,verticalTolerance:.65,
    label:'Atelier de souvenirs virtuels',description:'Un décor contemporain inventé pour le parcours des visiteurs. Aucun commerce réel à cet endroit n’est attesté.',
    wares:[
      {id:'stone-study',title:'Étude de maçonnerie en calcaire',model:'stone-study',theme:'Les assises et les joints',material:'Étude de forme originale',description:'Un petit modèle pédagogique de blocs disposés en assises : observe leurs joints et la différence entre une maquette et un relevé archéologique.',virtualDisplay:true},
      {id:'embroidered-card',title:'Carte illustrée des pyramides',model:'picture-card',theme:'Le paysage des monuments',material:'Papier et motif contemporain inventés',description:'Une illustration originale reliant les silhouettes des pyramides à la mémoire de ton parcours. Ce n’est ni une carte de fouille ni un plan historique.',virtualDisplay:true},
      {id:'alabaster-boat-study',title:'Étude de barque sculptée',model:'boat-study',theme:'La sculpture et les matériaux',material:'Aspect minéral évoquant l’albâtre',description:'Une barque de forme moderne conçue pour discuter des techniques de sculpture. Elle ne représente aucun objet archéologique identifié.',virtualDisplay:true}
    ]},
  gavrinis:{site:'gavrinis',portalPath:'/game/heritage/survey-experience/?site=gavrinis',ready:false,draftTheme:'Carnet des motifs géométriques · création contemporaine'},
  locmariaquer:{site:'locmariaquer',portalPath:'/game/heritage/survey-experience/?site=locmariaquer',ready:false,draftTheme:'Atlas illustré des mégalithes · création contemporaine'},
  sacsayhuaman:{site:'sacsayhuaman',ready:false,draftTheme:'Étude d’assemblage de formes polygonales · création contemporaine'},
  teotihuacan:{site:'teotihuacan',ready:false,draftTheme:'Carte des silhouettes monumentales · création contemporaine'},
  'el-salvador':{site:'el-salvador',ready:false,draftTheme:'Carnet pédagogique du paysage volcanique · création contemporaine'}
});
// No draft is promoted merely because a path/URL exists. The caller must pass
// a reviewed set of playable portal IDs from the game's actual route gate.
// This set is a local UX release gate, not a financial or server authority.
export function createVendorRegistry({verifiedPlayablePortals=[]}={}){
  const verified=new Set(Array.isArray(verifiedPlayablePortals)?verifiedPlayablePortals.filter(x=>typeof x==='string'):[]);
  const get=site=>{const v=Object.hasOwn(VENDOR_STATES,site)?VENDOR_STATES[site]:null;return v?.ready&&verified.has(site)?v:null};return Object.freeze({get,isActive:site=>Boolean(get(site)),available:()=>Object.values(VENDOR_STATES).filter(v=>v.ready&&verified.has(v.site))})
}
export function worldFromLocal(v,x,z){const c=Math.cos(v.position.yaw),s=Math.sin(v.position.yaw);return {x:v.position.x+c*x+s*z,z:v.position.z-s*x+c*z}}
export function vendorActorPosition(v){return worldFromLocal(v,v.actorLocal.x,v.actorLocal.z)}
export const VIRTUAL_ONLY_NOTICE='Atelier fictif : créations virtuelles, ni antiquité réelle ni achat, livraison, paiement ou réservation.';
const finitePosition=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.y);
export function createVendorVisit({registry,ground,eyeHeight=1.72}={}){
  if(!registry||typeof registry.get!=='function'||typeof ground!=='function'||!Number.isFinite(eyeHeight)||eyeHeight<=0||eyeHeight>3)throw new TypeError('Adaptateur de visite requis');
  let openSite=null,examined=new Set();
  const near=state=>{
    const v=registry.get(state?.site),p=state?.position;if(!v||state.walking!==true||state.ascent===true||!finitePosition(p))return false;
    const y=ground(p.x,p.z);if(!Number.isFinite(y)||Math.abs(p.y-(y+eyeHeight))>v.verticalTolerance)return false;
    const a=vendorActorPosition(v);return Math.hypot(p.x-a.x,p.z-a.z)<=v.visitRadius && !insideFootprint(v,p);
  };
  const update=state=>{if(!near(state)||openSite!==null&&state.site!==openSite){openSite=null;examined.clear()}return near(state)};
  function status(state){const available=update(state);const v=available?registry.get(state.site):null;return Object.freeze({available,open:available&&openSite===state.site,displayName:v?.displayName??null,saleEnabled:false,examined:Object.freeze([...examined])})}
  function begin(state){if(!update(state))return Object.freeze({ok:false,reason:'approche-le-stand',saleEnabled:false});openSite=state.site;const v=registry.get(state.site);return deepFreeze({ok:true,id:v.id,displayName:v.displayName,lines:['Bonjour, je suis Karim, un personnage fictif. On m’a dit que les pyramides cachent des secrets... surtout si tu oublies de mesurer les pierres !',v.description,'Observe les formes et les matériaux de ces créations originales.'],wares:v.wares,notice:VIRTUAL_ONLY_NOTICE,saleEnabled:false})}
  function examine(state,id){if(!update(state)||openSite!==state.site)return Object.freeze({ok:false,reason:'visite-fermee',saleEnabled:false});const item=registry.get(state.site).wares.find(x=>x.id===id);if(!item)return Object.freeze({ok:false,reason:'objet-inconnu',saleEnabled:false});examined.add(id);return deepFreeze({ok:true,item,notice:VIRTUAL_ONLY_NOTICE,examined:[...examined],saleEnabled:false})}
  return Object.freeze({status,begin,examine,close(){openSite=null;examined.clear()}})
}
export function insideFootprint(v,p){return Math.abs(p.x-v.position.x)<v.collision.w&&Math.abs(p.z-v.position.z)<v.collision.d}
