/** Mobile walking-only decluttering. Preserve the actual control nodes and
 * trusted native handlers: no forwarding clicks, no renderer/state access. */
export function attachCompactMenu(doc=document,win=window){
 const panel=doc.getElementById('panel'),controls=doc.getElementById('mobileControls'),toggle=doc.getElementById('compact-menu-toggle'),slot=doc.getElementById('compact-ascent-slot');
 const ascentStart=doc.getElementById('ascent-start'),ascentExit=doc.getElementById('ascent-exit'),info=doc.getElementById('ascent-info');
 if(!panel||!controls||!toggle||!slot||!ascentStart||!ascentExit||!info||ascentStart.parentNode!==info.parentNode||ascentExit.parentNode!==info.parentNode)return null;
 const home=info.parentNode,media=win.matchMedia('(max-width:700px)');let compact=false,open=false;
 // A dedicated atlas deep link explicitly requests the guided preparation.
 // Consume once on the initial mobile walking entry; free walk folds again.
 let guidedArrival=media.matches&&new URLSearchParams(win.location.search).get('guided')==='1';
 function focus(el){if(el&&!el.hidden){try{el.focus({preventScroll:true})}catch{el.focus()}}}
 function label(){const en=doc.documentElement.lang.toLowerCase().startsWith('en');
  toggle.textContent=open?(en?'Close':'Fermer'):'Menu';toggle.setAttribute('aria-label',open?(en?'Close exploration menu':'Fermer le menu d’exploration'):(en?'Open exploration menu':'Ouvrir le menu d’exploration'));}
 function visibility(){
  if(compact&&!open&&panel.contains(doc.activeElement))focus(toggle);
  controls.hidden=!compact;panel.hidden=compact&&!open;panel.inert=compact&&!open;toggle.setAttribute('aria-expanded',String(compact&&open));label();
 }
 function moveAscent(to){
  const active=doc.activeElement;
  for(const node of [ascentStart,ascentExit]){
   if(to===slot){if(node.parentNode!==slot)slot.append(node)}
   else if(node.parentNode!==home)home.insertBefore(node,info);
  }
  if(active===ascentStart||active===ascentExit)focus(active);
 }
 function sync(){
  const next=media.matches&&doc.body.classList.contains('walking')&&!doc.body.classList.contains('cinema-frame');
  if(next===compact){label();return;}
  if(next){
   compact=true;open=guidedArrival;guidedArrival=false;controls.hidden=false;moveAscent(slot);visibility();
  }else{
   const focusWasToggle=doc.activeElement===toggle;compact=false;open=false;panel.hidden=false;panel.inert=false;
   moveAscent(home);visibility();if(focusWasToggle&&!doc.body.classList.contains('cinema-frame'))focus(doc.getElementById('walk'));
  }
 }
 function toggleMenu(e){if(!e.isTrusted||!compact)return;open=!open;visibility();}
 function escape(e){if(e.isTrusted&&e.key==='Escape'&&compact&&open){open=false;visibility();focus(toggle)}}
 // Existing viewer switches the original button's hidden state during
 // ascent. Return focus to the newly visible equivalent rather than body.
 function preserveClickedFocus(e){
  const node=e.target.closest?.('button');if(!e.isTrusted||(node!==ascentStart&&node!==ascentExit))return;
  win.queueMicrotask(()=>{if(compact&&node.hidden)focus(node===ascentStart?ascentExit:ascentStart)});
 }
 function swapFocus(){
  if(!compact)return;
  const active=doc.activeElement;
  if((active===ascentStart&&ascentStart.hidden)||(active===ascentExit&&ascentExit.hidden))focus(ascentStart.hidden?ascentExit:ascentStart);
 }
 const observer=new win.MutationObserver(sync),ascentObserver=new win.MutationObserver(swapFocus);
 observer.observe(doc.body,{attributes:true,attributeFilter:['class']});observer.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 for(const node of [ascentStart,ascentExit])ascentObserver.observe(node,{attributes:true,attributeFilter:['hidden']});
 media.addEventListener('change',sync);toggle.addEventListener('click',toggleMenu);doc.addEventListener('keydown',escape);controls.addEventListener('click',preserveClickedFocus);sync();
 return {dispose(){observer.disconnect();ascentObserver.disconnect();media.removeEventListener('change',sync);toggle.removeEventListener('click',toggleMenu);doc.removeEventListener('keydown',escape);controls.removeEventListener('click',preserveClickedFocus);compact=false;open=false;panel.hidden=false;panel.inert=false;moveAscent(home);visibility();}};
}
if(typeof document!=='undefined')attachCompactMenu();
