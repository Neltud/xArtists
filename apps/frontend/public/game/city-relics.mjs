// Local collection derived from city visits. Never grants account or wallet rights.
const collections=[
 ['Art et culture','maison daily museum auction rwa market tours analytics editions venues guide world-rights',
 'Rapière du mécène|Égide de la presse|Loupe du conservateur|Marteau du commissaire|Bouclier de provenance|Balance du marchand|Flèche du voyageur|Rempart des indices|Presse à estampes|Lance des scènes|Écu du guide|Sceau des droits'],
 ['Création','studio gallery-builder nft-factory twin academy ads',
 'Pinceau de feu|Mur de fresques|Matrice de gravure|Lame miroir|Bouclier de l’académie|Prisme des affiches'],
 ['Intelligence','lia agents command lightning lab simulation entities',
 'Arc xOrus|Égide des agents|Compas tactique|Javelot de foudre|Dôme du laboratoire|Sablier des possibles|Lame des constellations'],
 ['Finance','trading tro tro-crosschain staking liquidity hatom burnify dao sale tip',
 'Sabre des chandeliers|Écu du trésor|Boussole des ponts|Hallebarde du validateur|Bouclier de liquidité|Orbe du collatéral|Flamme de la forge|Rempart du quorum|Abaque du courtier|Dague du pourboire'],
 ['Services','app wallet portfolio packs account identity payments history status legal',
 'Clé de duel|Bouclier du coffre|Atlas des actifs|Arc des pionniers|Égide du compte|Masque du gardien|Lance de règlement|Rempart des archives|Phare de veille|Épée de justice'],
 ['Communauté','civic-hall collective-gallery makers-house',
 'Épée civique|Bouclier mosaïque|Enclume des artisans']
]
export const relics=collections.flatMap(([family,ids,names])=>ids.split(' ').map((id,i)=>({
 id,family,name:names.split('|')[i],slot:i%3
})))
const effects=['Arme · +2 dégâts','Bouclier · −1 dégât reçu','Outil · +2 PV par parade']
export function startDuel(){return {hp:12,guardian:22,turn:0}}
export const incoming=turn=>[3,6,2][turn%3]
export function playTurn(state,guard,loadout,visited){
 if(state.hp<=0||state.guardian<=0)return state
 const active=slot=>relics.some(r=>r.slot===slot&&r.id===loadout[slot]&&visited.includes(r.id))
 const guardian=Math.max(0,state.guardian-(guard?1:4+2*active(0)))
 const damage=guard||!guardian?0:incoming(state.turn)-Number(active(1))
 const hp=Math.max(0,Math.min(12,state.hp+(guard&&active(2)?2:0)-damage))
 return {hp,guardian,turn:state.turn+1}
}
export function mountRelics(buildings,visits,route){
 const el=id=>document.getElementById(id)
 const panel=el('cityRelics'),list=el('relicList')
 if(!panel||!list)return
 // Presentation only. Never use session storage to grant ownership or bonuses.
 const badgeKey='xa.city.badge.v1'
 function showBadge(){
  let id
  try{id=sessionStorage.getItem(badgeKey)}catch{}
  const visible=typeof id==='string'&&/^[A-Za-z0-9]{3,20}-[a-f0-9]{6}-(?:[a-f0-9]{2}){1,8}$/.test(id)
  el('cityBadge').hidden=!visible
  el('cityBadgeName').textContent=visible?'✦ '+id:''
 }
 if(el('cityBadge')){
  showBadge()
  window.addEventListener('pageshow',showBadge)
  el('removeCityBadge').onclick=()=>{
   try{sessionStorage.removeItem(badgeKey)}catch{}
   el('cityBadge').hidden=true
   el('cityBadgeName').textContent=''
  }
 }
 const key='xartists.city.relics.v1'
 let gear=[null,null,null],state=startDuel()
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(Array.isArray(saved))gear=gear.map((_,i)=>saved[i])
 }catch{}
 const places=new Map(buildings.map(b=>[b.id,b]))
 const items=relics.filter(r=>places.has(r.id))
 for(const item of items)list.add(new Option(item.name,item.id))
 const grid=document.createElement('div')
 grid.id='quickRelics'
 el('relicGear').after(grid)
 const cards=items.map(item=>{
  const card=document.createElement('button')
  card.type='button'
  card.textContent=['⚔','◈','✦'][item.slot]+' '+item.name
  card.title=item.family+' · '+effects[item.slot]
  card.onclick=()=>{
   if(!visits().includes(item.id))return
   list.value=item.id
   el('relicAction').click()
  }
  grid.append(card)
  return card
 })
 function render(){
  const visited=visits()
  const owned=items.filter(r=>visited.includes(r.id))
  const equipped=gear.map((id,i)=>owned.find(r=>r.id===id&&r.slot===i))
  cards.forEach((card,i)=>{
   card.hidden=!owned.includes(items[i])
   card.setAttribute('aria-pressed',String(equipped.includes(items[i])))
  })
  el('relicCount').textContent=owned.length+' / '+items.length
  for(const [i,r] of items.entries())list.options[i].textContent=(equipped.includes(r)?'★ ':owned.includes(r)?'✓ ':'')+r.name
  const item=items.find(r=>r.id===list.value)
  if(!item)return
  el('relicHint').textContent=item.family+' · '+places.get(item.id).name+' · '+effects[item.slot]
  el('relicAction').textContent=!owned.includes(item)?'Indiquer la route':equipped.includes(item)?'Retirer':'Équiper'
  el('relicGear').textContent=equipped.map((r,i)=>r?.name||['Poings','Sans bouclier','Sans outil'][i]).join(' · ')
  const end=!state.guardian?'Victoire !':!state.hp?'Défaite.':'Prochain coup du gardien : '+incoming(state.turn)
  el('duelState').textContent='PV '+state.hp+'/12 · Gardien '+state.guardian+'/22 · '+end
  el('duelHit').disabled=el('duelGuard').disabled=!state.guardian||!state.hp
 }
 panel.addEventListener('toggle',render)
 list.onchange=render
 el('relicAction').onclick=()=>{
  const item=items.find(r=>r.id===list.value)
  if(!item)return
  if(!visits().includes(item.id)){route(places.get(item.id));return}
  gear[item.slot]=gear[item.slot]===item.id?null:item.id
  try{localStorage.setItem(key,JSON.stringify(gear))}catch{}
  render()
 }
 for(const id of ['duelHit','duelGuard','duelReset'])el(id).onclick=()=>{
  state=id==='duelReset'?startDuel():playTurn(state,id==='duelGuard',gear,visits())
  render()
 }
 render()
 return render
}
