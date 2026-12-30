(()=>{
'use strict'
const $=id=>document.getElementById(id)
const key='xa.astrolabe.lumiere.v1'
const scenes=[
 ['Gavrinis · Musée','La pierre qui écoute','Dans le musée désert, une dalle se met à vibrer. Une voix traverse le granit. « C’est Alma. Je suis de l’autre côté du cadran. Suis mes traces. » Trois empreintes de plus en plus profondes apparaissent.','De la plus légère à la plus profonde, tu reconnais une vague, une étoile puis un pic.','201','Le plus léger ouvre le passage. Commence par la vague.','La pierre te rend la voix d’Alma.','Gavrinis','museum'],
 ['Pont du Gard · Maison des Créateurs','Le courant inversé','Une rivière grimpe le long des arches. Dans son reflet, Alma laisse trois signes sur une barque. Tu lis de gauche à droite une étoile, un pic et une vague.','Le miroir de la barque inverse la gauche et la droite. Retrouve l’ordre sur la coque.','210','Le dernier signe du reflet devient le premier sur la coque.','La barque remonte le ciel. Dans son sillage flotte une boussole.','Pont du Gard','makers-house'],
 ['Gizeh · Académie','Midi sans ombre','La boussole projette trois ombres. Le sable efface les dessins, mais une phrase subsiste. « Mon frère aurait su lire le soleil. Il réparait les horloges de la ville. »','Le pic est au milieu. La vague se couche à l’ouest, à gauche du pic. L’étoile se lève à l’est. Retrouve les signes du levant au couchant.','012','Pars de la droite, là où se lève le soleil.','L’ombre d’une horloge ouvre une fenêtre sur les Andes.','Plateau de Gizeh · Grande pyramide','academy'],
 ['Sacsayhuamán · Rédaction DAILY','La lettre inachevée','Dans les archives de la ville, tu retrouves le dernier article d’Alma. La vingt-cinquième lumière était un signal de détresse. Le gardien a confondu sa voix avec une panne.','Le pic précède immédiatement la vague. L’étoile se trouve après la vague.','120','Pose le pic et la vague côte à côte, dans cet ordre.','La dernière ligne réapparaît. « J’ai laissé une porte dans la montagne. »','Sacsayhuamán','daily'],
 ['Bucegi · Tour xOrus','Le souffle de la montagne','Au pied du Sphinx de pierre, le brouillard dessine un escalier. Le gardien bloque la dernière marche. « Prouve que tu as suivi Alma. Rends-moi le premier signe de chacune de ses trois dernières étapes. »','Relis le journal. Prends le premier signe du Pont du Gard, puis de Gizeh, puis de Sacsayhuamán.','201','Les trois entrées du journal donnent la vague, l’étoile et le pic.','Le gardien baisse sa lanterne. Derrière lui, Alma tient le ciel entre ses mains.','Bucegi · Babele et Sfinxul','lia']
]
const glyph=['✦','△','≈'],names=['Étoile','Pic','Vague']
const initial=()=>({step:-1,code:'000',phase:'play',end:''})
function restore(raw){
 try{
  const x=JSON.parse(raw)
  if(!Number.isInteger(x.step)||x.step< -1||x.step>5||!/^([012]){3}$/.test(String(x.code))||typeof x.code!=='string')return initial()
  if(x.phase==='solved'&&scenes[x.step]?.[4]===x.code)return x
  if(x.phase==='play'&&x.step<5)return x
  if(x.step===5&&['','home','sky'].includes(x.end)&&x.phase==='play')return x
 }catch{}
 return initial()
}
let state=initial()
try{state=restore(localStorage.getItem(key))}catch{}
function save(){
 try{localStorage.setItem(key,JSON.stringify(state));$('save').textContent='Sauvegarde locale · sur cet appareil'}
 catch{$('save').textContent='Stockage indisponible · garde cette page ouverte.'}
}
function action(text,fn,primary=false,parent=$('actions')){
 const b=document.createElement('button');b.type='button';b.textContent=text
 if(primary)b.className='primary'
 b.onclick=fn;parent.append(b);return b
}
function art(i){
 const colors=['#37758d','#bf774c','#da935b','#724477','#367e85']
 const horizon=[
 '<path d="M0 425 Q160 240 290 365 L500 410V560H0Z"/><path fill="#101426" d="M165 410L181 336H289L307 410Z"/>',
 '<path fill="none" stroke="#48334c" stroke-width="26" d="M-20 440V385a90 90 0 0 1 180 0v55-55a90 90 0 0 1 180 0v55-55a90 90 0 0 1 180 0v55M0 277H500"/>',
 '<path d="M-45 460L122 281 300 460ZM120 460L318 212 530 460Z"/><path fill="#b37354" d="M318 212L365 460H530Z"/>',
 '<path d="M0 460V325H135V281H243V235H360V300H500V480Z"/>'+Array.from({length:5},(_,k)=>'<path fill="none" stroke="#b28885" d="M0 '+(339+k*25)+'h500"/>').join(''),
 '<path d="M0 490L120 282 165 320 284 175 500 471V540H0Z"/><path fill="#b8dbdb" d="M221 251L284 175 361 281 285 233 263 263 249 239Z"/>'
 ][i]||'<path d="M0 480V380H70V310L95 229 120 310V380H213V337H287V380H380V310L405 229 430 310V380H500V500Z"/>'
 const rings=[84,109,137].map((r,j)=>'<ellipse cx="250" cy="191" rx="'+r+'" ry="'+(j===1?44:r)+'" transform="rotate(-24 250 191)" fill="none" stroke="#ffe0a2" stroke-width="2"/>').join('')
 const stars=Array.from({length:62},(_,n)=>'<circle cx="'+((n*137)%499)+'" cy="'+(n*n*17%297)+'" r="'+(n%3*.55+.5)+'" fill="#fff3d4"/>').join('')
 const image=document.getElementById('cover')
 $('art').innerHTML=image&&(i<0||i===5)?'<img alt="" src="'+image.content.firstElementChild.src+'">':'<svg aria-hidden="true" viewBox="0 0 500 560" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#101126"/><stop offset=".62" stop-color="'+(colors[i]||'#98658a')+'"/><stop offset="1" stop-color="#f8c38b"/></linearGradient></defs><rect width="500" height="560" fill="url(#sky)"/>'+stars+'<circle cx="250" cy="191" r="48" fill="#ffe1aa"/>'+rings+'<g fill="#29233a">'+horizon+'</g><path fill="#191c32" d="M0 439L500 415V560H0Z"/></svg>'
 const caption=document.createElement('figcaption');caption.textContent=scenes[i]?.[7]||'Culture City · La tour nord';$('art').append(caption)
}
function render(){
 save()
 const i=state.step,scene=scenes[i],won=state.phase==='solved',done=Math.max(0,i+Number(won))
 for(const id of ['actions','travel','dials'])$(id).replaceChildren()
 $('feedback').textContent='';$('progress').value=done
 $('stage').textContent=done+' / 5 · Sceaux ouverts'
 $('book').textContent=scenes.slice(0,done).map(s=>s[7]+'   '+[...s[4]].map(n=>names[n]).join(' · ')+'\n'+s[6]).join('\n\n')||'Tes découvertes seront inscrites ici.'
 art(i)
 const set=(where,title,story,note)=>{for(const [id,value] of Object.entries({where,title,story,note}))$(id).textContent=value}
 const advance=()=>{state={...initial(),step:i+1};render()}
 if(i<0){
  set('Prologue · 1 joueur','La Vingt-Cinquième Lumière','Chaque nuit, les vingt-quatre feux de l’Astrolabe se reflètent dans le port. Ce soir, tu en comptes vingt-cinq. Le dernier clignote au rythme de ton cœur. Dans ta poche, le téléphone de ta sœur disparue se met à sonner.','Retrouve Alma. Ouvre les cinq sceaux avant de choisir le destin de la ville.')
  action('Décrocher et commencer →',advance,true)
 }else if(i===5){
  const end=state.end
  if(!end){
   set('L’Astrolabe · Dernier choix','Qui gardera la lumière ?','Alma t’attend sur la passerelle. « Si je rentre, l’Astrolabe s’éteindra. Si tu ouvres les anneaux, je pourrai guider ceux qui se perdent ici. Mais je ne pourrai plus redescendre. »','Les deux choix terminent cette aventure.')
   for(const [text,value] of [['Ramener Alma à la maison','home'],['Ouvrir les anneaux du ciel','sky']])action(text,()=>{state.end=value;render()},value==='home')
  }else{
   set('Épilogue · 5 sceaux sur 5',end==='home'?'Le matin sans étoiles':'La gardienne des passages',end==='home'?'La ville s’éveille sans ses feux. Alma serre ta main. Au café du port, elle dessine une nouvelle machine sur une serviette. Cette fois, elle a prévu deux places.':'Les anneaux se déploient. Une constellation apparaît au-dessus des toits. Chaque fois qu’un voyageur retrouve sa route, tu entends le rire de ta sœur.','Fin · La Vingt-Cinquième Lumière')
   action('Explorer l’autre choix',()=>{state.end='';render()})
   action('Rejouer depuis le début',()=>{state=initial();render()})
  }
 }else{
  set(scene[0],scene[1],won?scene[6]:scene[2],won?'Sceau ouvert · '+[...scene[4]].map(n=>names[n]).join(' · '):scene[3])
  if(!document.getElementById('cover')&&(location.protocol==='https:'||location.protocol==='http:')){
   const atlas=new URL('../heritage/world-atlas/index.html',location.href)
   atlas.searchParams.set('astrolabe',scene[7])
   const city=new URL('../',location.href)
   city.searchParams.set('place',scene[8])
   for(const [label,url] of [['Fiche du site réel ↗',atlas],['Lieu dans Culture City ↗',city]]){
    const link=document.createElement('a')
    link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent=label
    $('travel').append(link)
   }
  }
  if(won)action(i===4?'Rejoindre Alma →':'Continuer →',advance,true)
  else{
   for(let j=0;j<3;j++){
    const b=action('',()=>{const v=[...state.code];v[j]=String((Number(v[j])+1)%3);state.code=v.join('');paint();save();$('feedback').textContent=''},false,$('dials'))
    function paint(){const n=state.code[j];b.innerHTML='<span>'+glyph[n]+'</span>'+names[n];b.setAttribute('aria-label','Anneau '+(j+1)+' · '+names[n]+' · changer le signe')}
    paint()
   }
   $('feedback').textContent='Touche les trois signes pour les changer, de gauche à droite.'
   action('Valider le sceau',()=>{if(state.code===scene[4]){state.phase='solved';render()}else $('feedback').textContent='Le sceau résiste. '+[...state.code].filter((c,k)=>c===scene[4][k]).length+' / 3 signes bien placés. Réessaie.'},true)
   action('Demander un indice',()=>{$('feedback').textContent=scene[5]})
  }
 }
 $('title').focus({preventScroll:true});window.scrollTo(0,0)
}
render()
})()
