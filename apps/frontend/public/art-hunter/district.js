'use strict';
const byId = id => document.getElementById(id);
const view = byId('view'), panel = byId('panel');
const spaces = [
  {name:'Avenue des Verrières', image:'avenue.webp', focus:.73},
  {name:'Passage des libraires', image:'passage.webp', focus:.28},
  {name:'Quai des ateliers', image:'quai.webp', focus:.60}
];
const shops = [
  ['Librairie du Palais de Tokyo','Livres et magazines d’art contemporain au Palais de Tokyo, à Paris.','https://palaisdetokyo.com/lieu/la-librairie/'],
  ['Librairie-boutique du Petit Palais','Librairie et boutique du musée du Petit Palais, à Paris.','https://www.petitpalais.paris.fr/visiter/librairie-boutique']
];
const prompts = ['Repérez l’affiche DAILY sur l’avenue.','Cherchez l’indice dans la vitrine du passage.','Identifiez la pierre exposée sur le quai.','Meteorite identifiée · chasse terminée.'];
const key = 'xartists.art-hunter.seine.v1';
let step=0, area=0, volatile=false;
try {
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved && Number.isInteger(saved.step) && saved.step>=0 && saved.step<=3) step=saved.step;
  if(saved && Number.isInteger(saved.area) && spaces[saved.area]) area=saved.area;
} catch { /* An unavailable save starts a new visit. */ }
function save(){
  try {localStorage.setItem(key,JSON.stringify({step,area}));}
  catch {volatile=true;}
}
function advance(expected){
  if(step===expected){step++;save();}
  byId('objective').textContent=prompts[step];
}
function card(label,title,body,items){
  byId('kind').textContent=label;byId('heading').textContent=title;byId('detail').textContent=body;
  const actions=byId('actions');actions.replaceChildren();
  for(const [caption,destination] of items){
    const external=typeof destination==='string';
    const control=document.createElement(external?'a':'button');control.textContent=caption;
    if(external){control.href=destination;control.target='_blank';control.rel='noopener noreferrer';}
    else control.onclick=destination;
    actions.append(control);
  }
  if(!panel.open)panel.showModal();
}
function travel(index){if(panel.open)panel.close();area=index;save();render();}
function storeCard(index){
  const [name,info,url]=shops[index];
  card('COMMERCE RÉEL',name,info+' Cette vitrine est une interprétation fictive en 2056.',[['Voir la page officielle ↗',url]]);
}
function daily(){
  advance(0);
  card('AFFICHE xARTISTS','xArtists DAILY','Le journal artistique de xArtists. Au bas de l’affiche, une annotation vous mène à la vitrine éclairée du passage des libraires.',[
    ['Rejoindre le passage',()=>travel(1)],['Ouvrir DAILY ↗','https://xartists.art/explore/daily']
  ]);
}
function clue(){
  const found=step>=1;advance(1);
  card('CARNET DE CHASSE','Le feuillet sous verre',found?'Un fragment sombre suspendu devant la Seine. Au quai des ateliers, cherchez l’œuvre qui semble tombée du ciel.':'Un feuillet codé. L’affiche DAILY sur l’avenue porte le premier indice.',[[found?'Aller au quai':'Revenir sur l’avenue',()=>travel(found?2:0)]]);
}
function artwork(){
  if(step<2){card('GALERIE','Pierre en suspension','Il manque un indice pour identifier cette pièce.',[['Reprendre la piste',()=>travel(step===0?0:1)]]);return;}
  advance(2);card('CHASSE ACCOMPLIE','Meteorite','Vous avez identifié l’œuvre xArtists. '+(volatile?'La progression est conservée pour cette visite.':'La découverte est sauvegardée sur cet appareil.'),[['Voir la fiche MultiversX ↗','https://explorer.multiversx.com/nfts/NFTUDURI-2990b6-98'],['Visiter le musée xArtists ↗','https://xartists.art/explore/museum']]);
}
function point(x,y,label,action,type='pin',sub=''){
  const b=document.createElement('button');b.className=type;b.style.left=x+'%';b.style.top=y+'%';b.textContent=label;b.onclick=action;
  if(sub){const line=document.createElement('span');line.textContent=sub;b.append(line);}
  byId('points').append(b);
}
function gaze(fraction){view.scrollLeft=fraction*byId('world').offsetWidth-view.clientWidth/2;}
function render(){
  const scene=spaces[area];byId('photo').src=scene.image;byId('photo').alt=scene.name+' en 2056';byId('place').textContent=scene.name;
  byId('objective').textContent=prompts[step];byId('points').replaceChildren();
  if(area===0){
    point(7,18,'Librairie du Palais de Tokyo',()=>storeCard(0),'shop');
    point(91,25,'DAILY',daily,'wall','xArtists ↗');point(53,66,'Passage des libraires ↗',()=>travel(1));
  } else if(area===1){
    point(10,12,'Librairie du Petit Palais',()=>storeCard(1),'shop');point(24,66,'◇ Examiner le feuillet',clue);
    point(53,68,'Vers le quai ↗',()=>travel(2));point(7,81,'← Avenue',()=>travel(0));
  } else {
    point(4.5,22,'STUDIO',()=>card('AFFICHE xARTISTS','Creator Studio','Créer une œuvre ou préparer une exposition dans le Studio xArtists.',[['Ouvrir le Studio ↗','https://xartists.art/studio']]),'wall','xArtists ↗');
    point(62,59,'◇ Inspecter la sculpture',artwork);point(32,79,'← Passage',()=>travel(1));
  }
  gaze(scene.focus);
}
function pan(direction){view.scrollBy({left:direction*view.clientWidth*.44,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
byId('left').onclick=()=>pan(-1);byId('right').onclick=()=>pan(1);
byId('map').onclick=()=>card('PLAN DU QUARTIER','Paris · 2056','Choisissez un lieu pour vous y rendre.',spaces.map((s,i)=>[s.name+(i===area?' · ici':''),()=>travel(i)]));
byId('guide').onclick=()=>card('COMMANDES','Explorer le quartier','Balayez le panorama, utilisez les flèches du clavier ou les boutons ← et →. Touchez une enseigne, une affiche ou un indice pour l’inspecter. Le plan permet de changer de rue. En Ville 3D, utilisez ZQSD, WASD ou les flèches. Les cinq repères jaunes du plan signalent les entrées, la place de la DAO et le belvédère.',[['Retour à la rue',()=>panel.close()]]);
byId('close').onclick=()=>panel.close();
window.addEventListener('keydown',e=>{if(!panel.open && ['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();pan(e.key==='ArrowLeft'?-1:1);}});
let drag;
view.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse' && e.button===0 && !e.target.closest('button')){drag={x:e.clientX,offset:view.scrollLeft};view.setPointerCapture(e.pointerId);}});
view.addEventListener('pointermove',e=>{if(drag)view.scrollLeft=drag.offset+drag.x-e.clientX;});
view.addEventListener('lostpointercapture',()=>{drag=null;});
render();
