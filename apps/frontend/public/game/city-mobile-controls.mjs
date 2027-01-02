// Layout and input lifecycle only. Never changes physics, collision, saves or routes.
export function releaseCaptures(element, pointers) {
 for(const id of pointers.keys())try{if(element.hasPointerCapture(id))element.releasePointerCapture(id)}catch{}
 pointers.clear();
}
export function toolsOpen(document){return !!document.querySelector('.play-dock > details[open]:not([hidden]), #cityHudTools[open]:not([hidden])')}
const labels={fr:['HUD réduit','Afficher les détails du HUD','Masquer les détails du HUD'],en:['Compact HUD','Show HUD details','Hide HUD details'],es:['HUD compacto','Mostrar detalles','Ocultar detalles'],de:['Kompakt-HUD','HUD-Details anzeigen','HUD-Details ausblenden'],ru:['Компактный HUD','Показать детали','Скрыть детали'],uk:['Компактний HUD','Показати деталі','Приховати деталі'],zh:['精简界面','显示界面详情','隐藏界面详情'],ar:['واجهة مختصرة','إظهار تفاصيل الواجهة','إخفاء تفاصيل الواجهة']};
const actionPanelLabels={fr:['Commandes étendues','Afficher toutes les commandes du jeu'],en:['Extra controls','Show all game controls'],es:['Controles ampliados','Mostrar todos los controles del juego'],de:['Weitere Steuerung','Alle Spielsteuerungen anzeigen'],ru:['Дополнительное управление','Показать все элементы управления игрой'],uk:['Розширене керування','Показати всі елементи керування грою'],zh:['扩展控制','显示所有游戏控制'],ar:['عناصر تحكم إضافية','إظهار جميع عناصر التحكم في اللعبة']};
const artWallLabels={fr:['Œuvres','Œuvres et annonces'],en:['Artworks','Artworks and listings'],es:['Obras','Obras y anuncios'],de:['Kunstwerke','Kunstwerke und Angebote'],ru:['Работы','Работы и объявления'],uk:['Твори','Твори й оголошення'],zh:['作品','作品与公告'],ar:['الأعمال الفنية','الأعمال الفنية والإعلانات']};
const toolDrawerLabels={fr:'Menu du jeu',en:'Game menu',es:'Menú del juego',de:'Spielmenü',ru:'Меню игры',uk:'Меню гри',zh:'游戏菜单',ar:'قائمة اللعبة'};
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
 if(!play||!stage||!dock||!primary)return {sync(){},syncInputState(){},tick(){},dispose(){}};
 const button=document.createElement('button');button.type='button';button.id='compactHud';button.setAttribute('aria-controls','cityHudDetails');
 const context=play.querySelector('.hud-context');context.id='cityHudDetails';dock.prepend(button);
 // One drawer reuses the actual game elements; never clone or proxy an input.
 // It reserves ordinary layout space and scrolls, so none of these panels cover
 // the camera. All original IDs, event handlers and authoritative actions stay.
 const hud=play.querySelector('.hud'),drawer=document.createElement('details'),summary=document.createElement('summary'),drawerBody=document.createElement('div'),drawerActions=document.createElement('div'),details=document.createElement('section');
 drawer.id='cityHudTools';summary.id='cityHudToolsSummary';drawerBody.className='city-hud-tools-body';drawerActions.className='city-hud-tools-actions';details.id='embeddedPlaceDetails';const extra=document.createElement('button');extra.type='button';extra.id='cityHudExtraActions';extra.setAttribute('aria-pressed','false');const actionCore=primary.querySelector('.play-core')||primary;drawerActions.append(extra);drawer.append(summary,drawerBody);drawerBody.append(drawerActions,details);(hud||dock).append(drawer);
 extra.addEventListener('click',()=>{const show=!play.classList.contains('expanded-native-actions');play.classList.toggle('expanded-native-actions',show);extra.setAttribute('aria-pressed',String(show));folded=!show;sync();});
 const moved=new Map();let panelDocked=false;
 function embeddedCompact(){return document.documentElement.classList.contains('page-embed')&&window.matchMedia('(pointer:coarse), (max-width:700px), (max-height:500px)').matches;}
 function moveExisting(el,destination,before=null){
  if(!el||el.parentNode===destination)return;if(!moved.has(el)){const anchor=document.createComment('city-hud-v3:'+el.id);el.before(anchor);moved.set(el,anchor)}
  const active=document.activeElement,restoreFocus=active&&el.contains(active);
  if(before)destination.insertBefore(el,before);else destination.append(el);
  if(restoreFocus&&active.isConnected&&!active.closest('[hidden],[inert]')){if(drawer.contains(destination))drawer.open=true;active.focus({preventScroll:true});}
 }
 function restoreOne(el){
  const anchor=moved.get(el);if(!anchor)return;
  const active=document.activeElement,focused=active&&el.contains(active);
  anchor.after(el);anchor.remove();moved.delete(el);
  if(focused&&active.isConnected&&!active.closest('[hidden],[inert]'))active.focus({preventScroll:true});
 }
 function relocatePanels(enable,lang){
  if(panelDocked!==enable){panelDocked=enable;play.classList.toggle('embedded-game-layout',enable)}
  play.classList.add('game-hud-v3');
  const advanced=play.classList.contains('expanded-native-actions'),nav=play.querySelector('.navigation-hud'),bookshop=document.body.hasAttribute('data-premium-bookshop');
  // The actual render state and genuine notebook/art actions must stay visible
  // in the compact HUD. No cloned status, hidden automation-only affordance.
  moveExisting(document.getElementById('renderStatus'),nav,nav?.querySelector('.camera-quick')||null);
  for(const id of ['menuToggle','artWallButton'])restoreOne(document.getElementById(id));
  for(const id of ['wardrobeOpen','introOpen','filmOpen','skyLook','compactHud','leaveBuilding']){
   const el=document.getElementById(id);if(advanced||id==='leaveBuilding'&&!bookshop&&!el?.hidden&&available())restoreOne(el);else moveExisting(el,drawerActions);
  }
  for(const id of ['enter','galleryWorkshop','cityCommerce','stadiumAction','parcelOfferButton','muralOpen'])moveExisting(document.getElementById(id),actionCore);
  // Extended controls are an explicit player option. Restore all genuine native
  // controls, settings, and map to their original locations, never clone them.
  const near=document.getElementById('near');if(advanced)restoreOne(near);else moveExisting(near,drawerBody,details);
  if(advanced){for(const el of [...drawerBody.querySelectorAll(':scope > details')])restoreOne(el);for(const id of ['miniMapPanel','placeInfo'])restoreOne(document.getElementById(id));
   // Desktop's full GPS row consumed the dock's vertical budget. Reuse the
   // actual original GPS node beside the existing camera/status row, only in
   // standalone advanced desktop. GPS details scroll locally when opened.
   const gps=document.getElementById('cityGps'),inlineGps=!document.documentElement.classList.contains('page-embed')&&window.matchMedia('(pointer:fine) and (min-width:701px) and (min-height:750px)').matches;
   if(inlineGps)moveExisting(gps,nav);else restoreOne(gps);
  }
  else{for(const el of [...dock.querySelectorAll(':scope > details')])moveExisting(el,drawerBody,details);moveExisting(document.getElementById('cityGps'),drawerBody,details);for(const id of ['miniMapPanel','placeInfo']){const el=document.getElementById(id);if(bookshop&&id==='miniMapPanel')restoreOne(el);else moveExisting(el,details);}}
  const caption=placePanelLabels[lang]||placePanelLabels.en,toolCaption=toolDrawerLabels[lang]||toolDrawerLabels.en;
  if(details.getAttribute('aria-label')!==caption){details.setAttribute('aria-label',caption);details.lang=placePanelLabels[lang]?lang:'en';details.dir=lang==='ar'?'rtl':'ltr';}
  if(summary.textContent!==toolCaption)summary.textContent=toolCaption;const actionLabel=actionPanelLabels[lang]||actionPanelLabels.en;if(extra.textContent!==actionLabel[0])extra.textContent=actionLabel[0];extra.setAttribute('aria-label',actionLabel[1]);extra.lang=actionPanelLabels[lang]?lang:'en';extra.dir=lang==='ar'?'rtl':'ltr';drawer.lang=toolDrawerLabels[lang]?lang:'en';drawer.dir=lang==='ar'?'rtl':'ltr';
  const art=document.getElementById('artWallButton'),artLabel=artWallLabels[lang]||artWallLabels.en;if(art){if(art.textContent!==artLabel[0])art.textContent=artLabel[0];art.setAttribute('aria-label',artLabel[1]);art.lang=artWallLabels[lang]?lang:'en';art.dir=lang==='ar'?'rtl':'ltr'}
 }
 function restoreMoved(){for(const el of [...moved.keys()])restoreOne(el);drawer.remove();}
 // These real game actions have existing gameplay pause guards. Close the
 // ordinary UI drawer on the same user click before the original handler runs;
 // never synthesize an action or override its own authorization check.
 drawer.addEventListener('click',event=>{const action=event.target.closest?.('button');if(action&&['introOpen','filmOpen','skyLook','wardrobeOpen','leaveBuilding'].includes(action.id)&&!action.disabled&&drawer.open)drawer.open=false;},true);
 drawer.addEventListener('toggle',()=>{if(!drawer.open)for(const panel of drawerBody.querySelectorAll('details[open]'))panel.open=false;syncPauseState();sync()});
 drawer.addEventListener('keydown',event=>{if(event.key==='Escape'&&drawer.open){event.preventDefault();event.stopPropagation();drawer.open=false;summary.focus({preventScroll:true});sync()}});

 let folded=true,wasPaused=false,disposed=false,raf=0;
 // Open native details already synchronously block gameplay via toolsOpen.
 // Reflect that real state immediately on the input surface as well; do not
 // wait for a slow WebGL animation frame to cancel captured touch/keyboard.
 function syncPauseState(){
  if(disposed)return;
  const open=toolsOpen(document),ready=available(),blocked=paused()||open;
  primary.toggleAttribute('inert',blocked||!ready);
  if(blocked&&!wasPaused)cancel();wasPaused=blocked;
  return {open,ready,blocked};
 }
 function refresh(){
  raf=0;if(disposed)return;
  const embedded=embeddedCompact();relocatePanels(embedded,locale());const overlay=false; // V3 controls reserve their own dock at every size.
  play.classList.toggle('compact-controls-overlay',overlay);
  play.classList.toggle('compact-hud',folded);
  const {blocked,ready,open}=syncPauseState();
  const hidden=!ready||blocked&&!open;if(button.hidden!==hidden)button.hidden=hidden;
  const lang=locale(),copy=labels[lang]||labels.en;button.lang=labels[lang]?lang:'en';button.dir=lang==='ar'?'rtl':'ltr';if(button.textContent!==copy[0])button.textContent=copy[0];button.setAttribute('aria-pressed',String(folded));button.setAttribute('aria-label',copy[folded?1:2]);
 }
 function sync(){if(!disposed&&!raf)raf=window.requestAnimationFrame(refresh)}
 button.addEventListener('click',()=>{cancel();folded=!folded;refresh()});
 const obs=new window.ResizeObserver(sync);obs.observe(stage);obs.observe(play);
 const mo=new window.MutationObserver(records=>{if(records.some(r=>r.type==='attributes'&&r.attributeName==='open'&&r.target.tagName==='DETAILS'))syncPauseState();if(records.some(r=>r.type==='attributes'||[...r.addedNodes].some(n=>n.nodeType===1&&n.id==='cityGps')))sync()});mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-game-locale','class']});mo.observe(document.body,{attributes:true,attributeFilter:['data-premium-bookshop']});mo.observe(play,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden','inert']});mo.observe(document.getElementById('city-directory'),{attributes:true,attributeFilter:['hidden']});
 const reset=()=>{cancel();sync()};window.addEventListener('blur',reset);window.addEventListener('pagehide',reset);window.addEventListener('orientationchange',reset);document.addEventListener('visibilitychange',reset);const onDockToggle=()=>{syncPauseState();sync()};dock.addEventListener('toggle',onDockToggle,true);refresh();
 return {sync,syncInputState:syncPauseState,tick(paused){if(paused!==wasPaused){syncPauseState();sync()}},dispose(){disposed=true;window.cancelAnimationFrame(raf);obs.disconnect();mo.disconnect();window.removeEventListener('blur',reset);window.removeEventListener('pagehide',reset);window.removeEventListener('orientationchange',reset);document.removeEventListener('visibilitychange',reset);dock.removeEventListener('toggle',onDockToggle,true);restoreMoved();button.remove();primary.removeAttribute('inert');play.classList.remove('compact-controls-overlay','compact-hud','embedded-game-layout','game-hud-v3','expanded-native-actions');}};
}
