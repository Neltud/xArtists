// Layout and input lifecycle only. Never changes physics, collision, saves or routes.
export function releaseCaptures(element, pointers) {
 for(const id of pointers.keys())try{if(element.hasPointerCapture(id))element.releasePointerCapture(id)}catch{}
 pointers.clear();
}
export function toolsOpen(document){return !!document.querySelector('.play-dock > details[open]:not([hidden])')}
const labels={fr:['HUD réduit','Afficher les détails du HUD','Masquer les détails du HUD'],en:['Compact HUD','Show HUD details','Hide HUD details'],es:['HUD compacto','Mostrar detalles','Ocultar detalles'],de:['Kompakt-HUD','HUD-Details anzeigen','HUD-Details ausblenden'],ru:['Компактный HUD','Показать детали','Скрыть детали'],uk:['Компактний HUD','Показати деталі','Приховати деталі'],zh:['精简界面','显示界面详情','隐藏界面详情'],ar:['واجهة مختصرة','إظهار تفاصيل الواجهة','إخفاء تفاصيل الواجهة']};
const placePanelLabels={fr:'Carte et informations du lieu',en:'Map and place information',es:'Mapa e información del lugar',de:'Karte und Ortsinformationen',ru:'Карта и сведения о месте',uk:'Карта та відомості про місце',zh:'地图和地点信息',ar:'الخريطة ومعلومات المكان'};
const travelCopy={
 fr:['Aigle · H','Atterrir · H','Atterrissage…','Décoller · R','Atterrir · R','Remonter · R','Défi aérien','Quitter le défi','Vol fictif (H)','Vol électrique fictif (R)','Défi aérien fictif gratuit'],
 en:['Eagle · H','Land · H','Landing…','Take off · R','Land · R','Climb · R','Flight challenge','Leave challenge','Fictional flight (H)','Fictional electric flight (R)','Free fictional flight challenge'],
 es:['Águila · H','Aterrizar · H','Aterrizando…','Despegar · R','Aterrizar · R','Ascender · R','Reto aéreo','Salir del reto','Vuelo ficticio (H)','Vuelo eléctrico ficticio (R)','Reto aéreo ficticio gratuito'],
 de:['Adler · H','Landen · H','Landung…','Starten · R','Landen · R','Steigen · R','Flugaufgabe','Aufgabe verlassen','Fiktiver Flug (H)','Fiktiver Elektroflug (R)','Kostenlose fiktive Flugaufgabe'],
 ru:['Орёл · H','Посадка · H','Посадка…','Взлёт · R','Посадка · R','Подъём · R','Испытание','Выйти','Вымышленный полёт (H)','Вымышленный электрополёт (R)','Бесплатное испытание'],
 uk:['Орел · H','Посадка · H','Посадка…','Зліт · R','Посадка · R','Підйом · R','Випробування','Вийти','Вигаданий політ (H)','Вигаданий електрополіт (R)','Безплатне випробування'],
 zh:['鹰翼 · H','降落 · H','降落中…','起飞 · R','降落 · R','爬升 · R','飞行挑战','退出挑战','虚构飞行 (H)','虚构电动飞行 (R)','免费虚构飞行挑战'],
 ar:['نسر · H','هبوط · H','جارٍ الهبوط…','إقلاع · R','هبوط · R','صعود · R','تحدي الطيران','غادر التحدي','طيران خيالي (H)','طيران كهربائي خيالي (R)','تحدي طيران خيالي مجاني']
};
export function syncTravelButtons(document,lang,{eagle='idle',electric='idle',trial=false}={}){
 const row=travelCopy[lang]||travelCopy.en;
 for(const [id,label,aria] of [['eagleAction',row[eagle==='landing'?2:eagle==='flying'?1:0],row[8]],['electricFlightAction',row[electric==='landing'?5:electric==='flying'?4:3],row[9]],['flightTrialAction',row[trial?7:6],row[10]]]){
  const el=document.getElementById(id);if(!el)continue;el.lang=travelCopy[lang]?lang:'en';el.dir=lang==='ar'?'rtl':'ltr';if(el.textContent!==label)el.textContent=label;el.setAttribute('aria-label',aria);
 }
}
export function mountMobileControls({document,window,available,paused,cancel,locale}){
 const play=document.getElementById('city-play'),stage=play?.querySelector('.stage'),dock=play?.querySelector('.play-dock'),primary=dock?.querySelector('.play-primary');
 if(!play||!stage||!dock||!primary)return {sync(){},tick(){},dispose(){}};
 const button=document.createElement('button');button.type='button';button.id='compactHud';button.setAttribute('aria-controls','cityHudDetails');
 const context=play.querySelector('.hud-context');context.id='cityHudDetails';dock.prepend(button);
 // In the small embedded game, move the actual optional panels (not copies)
 // out of the stage. Preserve their existing IDs/listeners and exact return
 // anchors so orientation changes or leaving embed cannot change navigation.
 const details=document.createElement('section');details.id='embeddedPlaceDetails';details.hidden=true;
 const panels=['miniMapPanel','placeInfo'].map(id=>document.getElementById(id)).filter(el=>!!el&&el.parentNode===stage).map(el=>{const anchor=document.createComment('embedded-place-panel:'+el.id);el.before(anchor);return {el,anchor}});
 let panelDocked=false;
 function embeddedCompact(){return document.documentElement.classList.contains('page-embed')&&window.matchMedia('(pointer:coarse), (max-width:700px), (max-height:500px)').matches;}
 function relocatePanels(enable,lang){
  if(panelDocked!==enable){const active=document.activeElement,restoreFocus=panels.some(({el})=>active&&el.contains(active));panelDocked=enable;play.classList.toggle('embedded-game-layout',enable);
   if(enable){dock.after(details);for(const {el} of panels)details.append(el);details.hidden=false;}
   else{for(const {el,anchor} of panels)anchor.after(el);details.remove();details.hidden=true;}
   if(restoreFocus&&active?.isConnected&&!active.closest('[hidden],[inert]'))active.focus({preventScroll:true});}
  const caption=placePanelLabels[lang]||placePanelLabels.en;if(details.getAttribute('aria-label')!==caption){details.setAttribute('aria-label',caption);details.lang=placePanelLabels[lang]?lang:'en';details.dir=lang==='ar'?'rtl':'ltr';}
 }

 let folded=window.matchMedia('(orientation:landscape) and (max-height:500px)').matches,wasPaused=false,disposed=false,raf=0;
 function refresh(){
  raf=0;if(disposed)return;
  const blocked=paused(),ready=available(),open=toolsOpen(document),embedded=embeddedCompact();relocatePanels(embedded,locale());const rect=stage.getBoundingClientRect(),box=play.getBoundingClientRect();
  const dockedHeight=play.classList.contains('compact-controls-overlay')?0:primary.getBoundingClientRect().height;
  const overlay=!embedded&&ready&&!blocked&&!open&&rect.width>=300&&(rect.height+dockedHeight>=170||window.innerWidth>window.innerHeight&&window.innerHeight>=320)&&window.matchMedia('(pointer:coarse)').matches;
  play.classList.toggle('compact-controls-overlay',overlay);
  play.classList.toggle('compact-hud',folded);
  primary.toggleAttribute('inert',blocked||!ready||open);
  const hidden=!ready||blocked&&!open||open;if(button.hidden!==hidden)button.hidden=hidden;
  if(overlay){play.style.setProperty('--control-left',Math.max(0,rect.left-box.left)+'px');play.style.setProperty('--control-right',Math.max(0,box.right-rect.right)+'px');play.style.setProperty('--control-bottom',Math.max(0,box.bottom-rect.bottom)+'px')}
  if(blocked&&!wasPaused)cancel();wasPaused=blocked;
  const lang=locale(),copy=labels[lang]||labels.en;button.lang=labels[lang]?lang:'en';button.dir=lang==='ar'?'rtl':'ltr';if(button.textContent!==copy[0])button.textContent=copy[0];button.setAttribute('aria-pressed',String(folded));button.setAttribute('aria-label',copy[folded?1:2]);
 }
 function sync(){if(!disposed&&!raf)raf=window.requestAnimationFrame(refresh)}
 button.addEventListener('click',()=>{cancel();folded=!folded;refresh()});
 const obs=new window.ResizeObserver(sync);obs.observe(stage);obs.observe(play);
 const mo=new window.MutationObserver(sync);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-game-locale','class']});mo.observe(play,{subtree:true,attributes:true,attributeFilter:['open','hidden','inert']});mo.observe(document.getElementById('city-directory'),{attributes:true,attributeFilter:['hidden']});
 const reset=()=>{cancel();sync()};window.addEventListener('blur',reset);window.addEventListener('pagehide',reset);window.addEventListener('orientationchange',reset);document.addEventListener('visibilitychange',reset);dock.addEventListener('toggle',sync,true);refresh();
 return {sync,tick(paused){if(paused!==wasPaused)sync()},dispose(){disposed=true;window.cancelAnimationFrame(raf);obs.disconnect();mo.disconnect();window.removeEventListener('blur',reset);window.removeEventListener('pagehide',reset);window.removeEventListener('orientationchange',reset);document.removeEventListener('visibilitychange',reset);dock.removeEventListener('toggle',sync,true);button.remove();primary.removeAttribute('inert');relocatePanels(false,locale());for(const {anchor} of panels)anchor.remove();play.classList.remove('compact-controls-overlay','compact-hud','embedded-game-layout');}};
}
