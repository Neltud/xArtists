import {quickGuideLabels} from './city-quick-guide.mjs';
import {mallStops,mallStop} from './city-mall-wayfinding.mjs';
import {buildings,gardenShops,nearbyGardenKiosk} from './city-map.mjs'
import {shoppingSites,nearbyShopping} from './city-shopping.mjs'

const destinations=[
 ...shoppingSites.map(s=>({id:s.id,name:s.name,service:s.service,door:s.door,indoor:true})),
 ...gardenShops.map(s=>({id:s.shopId,name:s.name,service:s.service,door:s.approach,indoor:false}))
]
export const shops=Object.freeze(destinations.map(s=>Object.freeze({
 ...s,shop:true,serviceName:buildings.find(b=>b.id===s.service).name
})))

export function atShop(shop,point){
 return shop.indoor?nearbyShopping(point)?.id===shop.id:nearbyGardenKiosk(point)?.shopId===shop.id
}

export function mountShopRoutes({position,mode,guide,locale=()=>document.documentElement?.lang||'fr'}){
 const panel=document.getElementById('cityShops')
 if(!panel)return
 const list=document.getElementById('shopChoice')
 const action=document.getElementById('shopGuide')
 const hint=document.getElementById('shopHint')
 const stops=document.getElementById('mallStopGroup'),stop=document.getElementById('mallStopChoice')
 for(const q of mallStops)stop.append(new Option(q.name,q.id))
 for(const indoor of [true,false]){
  const group=document.createElement('optgroup')
  group.label=indoor?'Boutiques à visiter':'Vitrines des jardins'
  for(const shop of shops.filter(s=>s.indoor===indoor))group.append(new Option(shop.name,shop.id))
  list.append(group)
 }
 const selected=()=>shops.find(s=>s.id===list.value)
 const quick=document.getElementById('cityQuickBookshop'),book=shops.find(s=>s.id==='book-hall'&&s.indoor);
 // Reuse the canonical Book destination and the same route callback as the dropdown.
 if(quick)quick.onclick=()=>{const kind=mode();if(book&&kind!=='accessible'&&kind!=='car')guide(book,null)};
 function refresh(){
  const kind=mode();
  if(quick){const lang=locale();quick.hidden=!book||kind==='accessible';quick.disabled=kind==='car';quick.lang=lang;quick.dir=lang==='ar'?'rtl':'ltr';const label=quickGuideLabels(lang).bookAction;if(quick.textContent!==label)quick.textContent=label;}
  const shop=selected()
  if(!shop)return
  const p=position(),isMall=shop.id==='stage-hall'
  stops.hidden=!isMall
  const distance=Math.round(Math.hypot(shop.door.x-p.x,shop.door.z-p.z))
  const detail=kind==='accessible'?'Visite du lieu associé':kind==='car'?'Descends du véhicule pour suivre le trajet à pied.':
   atShop(shop,p)?'À proximité · '+(shop.indoor?'Entrer':'Consulter'):distance+' m à vol d’oiseau'
  hint.textContent=isMall?(kind==='accessible'?'Dossier accessible sans marche · ':kind==='mall'?'RDC · ':kind==='car'?detail+' · ':detail+' · entrée unique puis ')+mallStop(stop.value)?.name:shop.serviceName+' · '+detail
  action.disabled=kind==='car'
  action.textContent=isMall?(kind==='accessible'?'Consulter la destination':kind==='mall'?'Suivre le chemin intérieur':'Itinéraire vers la galerie'):kind==='accessible'?'Choisir ce lieu':'Itinéraire à pied'
 }
 list.onchange=refresh
 stop.onchange=refresh
 panel.addEventListener('toggle',refresh)
 action.onclick=()=>{const shop=selected();if(shop&&mode()!=='car')guide(shop,shop.id==='stage-hall'?stop.value:null)}
 refresh()
 return refresh
}
