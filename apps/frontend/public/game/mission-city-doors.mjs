// Fictional interiors attach to existing city entrances. Never invent real coordinates.
const doors = Object.freeze({
 street:'guide', garden:'collective-gallery', workshop:'makers-house', shelter:'maison',
 chapel:'museum', civic:'civic-hall', assembly:'dao', apartment:'maison', roof:'analytics',
 desert:'simulation', coast:'tours', cave:'twin', mountain:'tours', market:'market',
 camp:'packs', lab:'lab', transit:'tours', medical:'academy', airport:'tours',
 office:'command', studio:'lightning', court:'legal', hall:'venues'
});
const annexes = {
 workshop:['studio','gallery-builder','nft-factory'], street:['daily','world-rights','history'],
 lab:['lia'], civic:['status'], office:['agents'], assembly:['ads'], hall:['editions'],
 transit:['app'], medical:['identity'], apartment:['account'], court:['rwa','auction','payments']
};
export function cityDoor(loc) {
 return loc?.anchor === null && Object.hasOwn(doors,loc.archetype) ? (annexes[loc.archetype]?.[loc.variant-1]??doors[loc.archetype]) : null;
}

export function mountCityStory({buildings,pause,guide,canOpen}) {
 const frame=document.createElement('iframe'),back=document.createElement('button');
 frame.title='ART HUNTER · Campagne locale';
 frame.src='./mission-campaign-story.html';
 frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:20000;background:#081719';
 back.type='button';
 back.style.cssText='position:fixed;right:12px;top:calc(10px + env(safe-area-inset-top));z-index:20001;max-width:65vw;padding:10px;border-radius:12px;background:#172936;color:#fff;border:1px solid #e8c986';
 let door=null;
 function show(active){
  frame.hidden=!active;
  frame.dispatchEvent(new CustomEvent('story-visible',{detail:active}));
  pause(active);
  back.textContent=active?(door?'Suivre le GPS · '+door.name:'Retour en ville'):'Reprendre le récit';
  if(active)frame.focus();
  else{
   back.blur();
   if(door)guide(door);
  }
 }
 frame.addEventListener('story-door',event=>{
  door=buildings.find(b=>b.id===event.detail)??null;
  if(!frame.hidden)back.textContent=door?'Suivre le GPS · '+door.name:'Retour en ville';
 });
 frame.addEventListener('story-route',()=>{
  if(door&&!frame.hidden)show(false);
 });
 back.onclick=()=>{if(!frame.hidden||canOpen())show(frame.hidden)};
 document.body.append(frame,back);
 show(true);
 return (nearest,manual=false)=>{if((!manual&&(!door||door.id!==nearest?.id))||!frame.hidden||!canOpen())return false;show(true);return true};
}
