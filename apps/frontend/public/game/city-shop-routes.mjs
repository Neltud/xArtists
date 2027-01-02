import {shopName,shopText} from './city-shop-copy.mjs';
import {localizedBuildingName} from './city-place-names-locale.mjs';
import {quickGuideLabels} from './city-quick-guide.mjs';
import {mallStops} from './city-mall-wayfinding.mjs';
import {buildings,gardenShops,nearbyGardenKiosk} from './city-map.mjs'
import {shoppingSites,nearbyShopping} from './city-shopping.mjs'

const destinations=[
 ...shoppingSites.map(s=>({id:s.id,name:s.name,service:s.service,door:s.door,indoor:true})),
 ...gardenShops.map(s=>({id:s.shopId,name:s.name,service:s.service,door:s.approach,indoor:false}))
]
export const shops=Object.freeze(destinations.map(s=>Object.freeze({
 ...s,shop:true,serviceName:buildings.find(b=>b.id===s.service).name
})))

export const shopRouteTarget=id=>shops.find(s=>s.id===id)||null;
export function atShop(shop,point){
 return shop.indoor?nearbyShopping(point)?.id===shop.id:nearbyGardenKiosk(point)?.shopId===shop.id
}

export function mountShopRoutes({position,mode,guide,guideMarket=()=>{},locale=()=>document.documentElement?.lang||'fr'}){
 const panel=document.getElementById('cityShops')
 if(!panel)return
 const list=document.getElementById('shopChoice')
 const action=document.getElementById('shopGuide')
 const hint=document.getElementById('shopHint')
 const stops=document.getElementById('mallStopGroup'),stop=document.getElementById('mallStopChoice')
 const stopOptions=mallStops.map(q=>{const el=new Option(q.name,q.id);stop.append(el);return [q,el]});
 const groups=[],shopOptions=[];
 for(const indoor of [true,false]){
  const group=document.createElement('optgroup')
  group.label=indoor?'Boutiques à visiter':'Vitrines des jardins'
  for(const shop of shops.filter(s=>s.indoor===indoor)){const el=new Option(shop.name,shop.id);group.append(el);shopOptions.push([shop,el])}
  list.append(group);groups.push([indoor,group])
 }
 const selected=()=>shopRouteTarget(list.value)
 const showroom=document.getElementById('cityShowroomDemo');
 const market=document.getElementById('cityMarketRoute');if(market)market.onclick=()=>{if(mode()!=='car')guideMarket()};
 let previousLang;
 const quick=document.getElementById('cityQuickBookshop'),book=shops.find(s=>s.id==='book-hall'&&s.indoor);
 // Reuse the canonical Book destination and the same route callback as the dropdown.
 if(quick)quick.onclick=()=>{const kind=mode();if(book&&kind!=='accessible'&&kind!=='car')guide(book,null)};
 function refresh(){
  const kind=mode(),lang=locale(),t=(key,vars)=>shopText(lang,key,vars);
  if(lang!==previousLang){previousLang=lang;panel.lang=lang;panel.dir=lang==='ar'?'rtl':'ltr';
   for(const [id,key] of [['cityShopsSummary','summary'],['cityMarket','marketCatalog'],['cityMarketRoute','marketRoute'],['shopChoiceLabel','destination'],['mallStopLabel','mall']]){const e=document.getElementById(id);if(e)e.textContent=t(key);}
   for(const [indoor,group] of groups)group.label=t(indoor?'indoor':'garden');
   for(const [shop,el] of shopOptions)el.text=shopName(shop,lang);
   for(const [q,el] of stopOptions)el.text=t(q.id==='GH-04'?'cafe':'forum');
  }
  if(market){market.disabled=kind==='car';market.textContent=t(kind==='accessible'?'marketAccess':'marketRoute');}
  if(showroom){const params=new URLSearchParams({lang});if(kind==='accessible')params.set('view','accessible');showroom.href='./showroom/index.html?'+params;showroom.textContent=t(kind==='accessible'?'showroomAccess':'showroomDemo');}
  if(quick){const lang=locale();quick.hidden=!book||kind==='accessible';quick.disabled=kind==='car';quick.lang=lang;quick.dir=lang==='ar'?'rtl':'ltr';const label=quickGuideLabels(lang).bookAction;if(quick.textContent!==label)quick.textContent=label;}
  const shop=selected()
  if(!shop)return
  const p=position(),isMall=shop.id==='stage-hall'
  stops.hidden=!isMall
  const distance=Math.round(Math.hypot(shop.door.x-p.x,shop.door.z-p.z))
  const detail=kind==='accessible'?t('accessible'):kind==='car'?t('car'):
   atShop(shop,p)?t(shop.indoor?'nearEnter':'nearView'):t('distance',{n:distance})
  hint.textContent=isMall?(kind==='accessible'?t('dossier')+' · ':kind==='mall'?t('floor')+' · ':kind==='car'?detail+' · ':detail+' · '+t('singleEntry')+' ')+t(stop.value==='GH-04'?'cafe':'forum'):localizedBuildingName(shop.service,lang)+' · '+detail
  action.disabled=kind==='car'
  action.textContent=isMall?t(kind==='accessible'?'view':kind==='mall'?'indoorRoute':'galleryRoute'):t(kind==='accessible'?'choose':'walk')
 }
 list.onchange=refresh
 stop.onchange=refresh
 panel.addEventListener('toggle',refresh)
 action.onclick=()=>{const shop=selected();if(shop&&mode()!=='car')guide(shop,shop.id==='stage-hall'?stop.value:null)}
 refresh()
 return refresh
}
