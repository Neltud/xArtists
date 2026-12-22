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

export function mountShopRoutes({position,mode,guide}){
 const panel=document.getElementById('cityShops')
 if(!panel)return
 const list=document.getElementById('shopChoice')
 const action=document.getElementById('shopGuide')
 const hint=document.getElementById('shopHint')
 for(const indoor of [true,false]){
  const group=document.createElement('optgroup')
  group.label=indoor?'Boutiques à visiter':'Vitrines des jardins'
  for(const shop of shops.filter(s=>s.indoor===indoor))group.append(new Option(shop.name,shop.id))
  list.append(group)
 }
 const selected=()=>shops.find(s=>s.id===list.value)
 function refresh(){
  const shop=selected()
  if(!shop)return
  const p=position(),kind=mode()
  const distance=Math.round(Math.hypot(shop.door.x-p.x,shop.door.z-p.z))
  const detail=kind==='accessible'?'Visite du lieu associé':kind==='car'?'Descends du véhicule pour suivre le trajet à pied.':
   atShop(shop,p)?'À proximité · '+(shop.indoor?'Entrer':'Consulter'):distance+' m à vol d’oiseau'
  hint.textContent=shop.serviceName+' · '+detail
  action.disabled=kind==='car'
  action.textContent=kind==='accessible'?'Choisir ce lieu':'Itinéraire à pied'
 }
 list.onchange=refresh
 panel.addEventListener('toggle',refresh)
 action.onclick=()=>{const shop=selected();if(shop&&mode()!=='car')guide(shop)}
 refresh()
 return refresh
}
