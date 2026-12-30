// Fictional design prompts. Site order is checked against the French source catalogue.
export const constellations=[
 ['Gavrinis','museum','identity','Dessine un signe pour ton personnage.','Draw a symbol for your character.'],
 ['Er-Grah','twin','portfolio','Imagine le double miniature du relief.','Imagine a miniature twin of the terrain.'],
 ['Table-des-Marchands','gallery-builder','market','Compose une galerie sous une dalle suspendue.','Design a gallery beneath a suspended slab.'],
 ['Grand Menhir brisé','studio','burnify','Réunis les fragments en une sculpture de lumière.','Reassemble fragments into a sculpture of light.'],
 ['Carnac Ménec','entities','status','Relie les pierres par un réseau de lueurs.','Link the stones with a network of lights.'],
 ['Kerlescan','simulation','agents','Observe comment les ombres changeraient avec deux soleils.','Imagine shadows cast by two suns.'],
 ['Petit-Mont','tours','app','Trace une promenade entre terre et mer.','Sketch a walk between land and sea.'],
 ['Barnenez','history','account','Raconte la mémoire d’une chambre oubliée.','Tell the story of a forgotten chamber.'],
 ['Sanctuaire de Corseul','civic-hall','legal','Imagine les règles d’un refuge partagé.','Imagine rules for a shared sanctuary.'],
 ['Pont du Gard','makers-house','liquidity','Prolonge une arche par une rivière suspendue.','Extend an arch into a suspended river.'],
 ['Arènes de Nîmes','venues','packs','Invente une épreuve pour le stade des Trois Lunes.','Invent a challenge for the Three Moons stadium.'],
 ['Théâtre d’Orange','ads','sale','Compose l’affiche d’un spectacle nocturne.','Create a poster for a night show.'],
 ['Temple de Taffeh','world-rights','rwa','Imagine un carnet de voyage pour une œuvre.','Imagine a travel journal for an artwork.'],
 ['El Castillo, Chichén Itzá','lightning','tro','Imagine un escalier qui allume les étoiles.','Imagine a staircase that lights the stars.'],
 ['Panthéon','maison','tip','Place une œuvre sous un seul rayon de soleil.','Place an artwork beneath a single sunbeam.'],
 ['Stonehenge','lab','analytics','Compose un cadran à partir des ombres.','Build a dial out of shadows.'],
 ['Plateau de Gizeh · Grande pyramide','academy','command','Cadre les lignes du plateau dans un paysage futuriste.','Frame the plateau in a future landscape.'],
 ['Colisée','collective-gallery','auction','Transforme les gradins en galerie circulaire.','Turn the stands into a circular gallery.'],
 ['Forum de Pompéi','dao','trading','Réinvente une place où les habitants se réunissent.','Reimagine a square for citizens to gather.'],
 ['Angkor Wat','editions','staking','Écris la légende d’un jardin qui se reflète dans le ciel.','Write the legend of a garden reflected in the sky.'],
 ['Huaca Cao Viejo','nft-factory','wallet','Crée un motif original pour un insigne fictif.','Design an original pattern for a fictional badge.'],
 ['Arc d’Hadrien','guide','tro-crosschain','Imagine un seuil entre deux villes.','Imagine a gateway between two cities.'],
 ['Bucegi · Babele et Sfinxul','lia','hatom','Cherche une silhouette dans la roche et invente son récit.','Find a silhouette in the rocks and invent its story.'],
 ['Sacsayhuamán','daily','payments','Raconte la construction d’une citadelle imaginaire.','Tell the story of an imaginary citadel.']
]
export const siteForPlace=id=>constellations.findIndex(row=>row[1]===id||row[2]===id)
export function routeId(data){
 if(data?.type!=='xa:astrolabe-route'||!Number.isInteger(data.index)||![1,2].includes(data.slot))return null
 return constellations[data.index]?.[data.slot]??null
}
export function renderConstellation(parent,index,site,lang,places,embedded){
 const row=constellations[index]
 if(!row||row[0]!==site)return
 const en=lang==='en'
 const add=(tag,text)=>{
  const el=document.createElement(tag)
  el.textContent=text
  parent.append(el)
  return el
 }
 add('h3',(en?'Tide Astrolabe · fiction':'Astrolabe des Marées · fiction')+' '+(index+1)+'/24')
 add('p',row[en?4:3])
 add('p',en?'Creative prompt. Two city destinations, no purchase or reward.':'Piste créative libre. Deux destinations en ville, sans achat ni récompense.')
 for(const slot of [1,2]){
  const place=places.find(b=>b.id===row[slot])
  if(!place)continue
  const link=add(embedded?'button':'a',(embedded?'GPS · ':en?'Visit · ':'Visiter · ')+place.name)
  link.style.cssText='display:flex;align-items:center;min-height:44px;width:100%;box-sizing:border-box;padding:9px 12px;margin:6px 0;border-radius:12px;border:1px solid #977bb8;background:#231b34;color:#fff4da;text-align:start;white-space:normal;overflow-wrap:anywhere;cursor:pointer'
  if(embedded){
   link.type='button'
   link.onclick=()=>window.parent.postMessage({type:'xa:astrolabe-route',index,slot},location.origin)
  }else link.href='../../?place='+encodeURIComponent(place.id)+'&lang='+(en?'en':'fr')
 }
}
