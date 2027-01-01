// A small overlay, not a second UI application. Existing joystick stays the input.
const langs=['fr','en','es','de','ru','uk','zh','ar'];
const words={
 title:['LIBRAIRIE HORIZON','HORIZON BOOKSHOP','LIBRERÍA HORIZON','BUCHHANDLUNG HORIZON','КНИЖНЫЙ HORIZON','КНИГАРНЯ HORIZON','HORIZON 书店','مكتبة HORIZON'],
 explore:['Observe · vise les objets','Explore · aim at an object','Explora · apunta al objeto','Erkunde · visiere ein Objekt','Осмотрись · наведи на предмет','Озирнися · наведи на предмет','探索 · 瞄准物品','استكشف · صوّب نحو القطعة'],
 interact:['Observer','Observe','Observar','Ansehen','Осмотреть','Оглянути','观察','شاهد'],
 resident:['Libraire','Bookseller','Librero','Buchhändler','Книготорговец','Книгар','书商','بائع الكتب'],
 greet:['Saluer','Greet','Saludar','Grüßen','Поздороваться','Привітатися','问候','حيّ'],
 clue:['Observer, imaginer, exposer : ATLAS → MEMO → FORMA.','Observe, imagine, exhibit: ATLAS → MEMO → FORMA.','Observar, imaginar, exponer: ATLAS → MEMO → FORMA.','Beobachten, gestalten, ausstellen: ATLAS → MEMO → FORMA.','Наблюдай, задумай, выставляй: ATLAS → MEMO → FORMA.','Спостерігай, уявляй, виставляй: ATLAS → MEMO → FORMA.','观察、构思、展出：ATLAS → MEMO → FORMA。','راقب وتخيل واعرض: ATLAS → MEMO → FORMA.'],
 terminal:['Éditions','Editions','Ediciones','Editionen','Издания','Видання','版本','الإصدارات'],
 exit:['Sortir','Exit','Salir','Ausgang','Выход','Вихід','退出','خروج'],
 map:['Plan','Map','Plano','Karte','Карта','Мапа','地图','خريطة'],
 unavailable:['Librairie indisponible · reste dans la ville','Bookshop unavailable · stay in the city','Librería no disponible · permanece en la ciudad','Buchhandlung nicht verfügbar · bleib in der Stadt','Книжный недоступен · оставайся в городе','Книгарня недоступна · залишайся в місті','书店不可用 · 留在城中','المكتبة غير متاحة · ابق في المدينة'],
 loading:['Ouverture de la librairie…','Opening the bookshop…','Abriendo la librería…','Buchhandlung öffnet…','Открываем книжный…','Відкриваємо книгарню…','正在打开书店…','جار فتح المكتبة…']
};
export const premiumCopy=(key,lang='fr')=>words[key]?.[Math.max(0,langs.indexOf(lang))]||'';
export function mountPremiumHud({stage,onAction,onExit,lang}){
 const el=document.createElement('section');el.id='premiumBookshopHud';el.setAttribute('aria-label',premiumCopy('title',lang()));
 function node(tag,id,parent=el){const v=document.createElement(tag);v.id=id;parent.append(v);return v;}
 const title=node('strong','premiumTitle'),reticle=node('span','premiumReticle'),map=node('button','premiumMapToggle'),exit=node('button','premiumEmergencyExit'),hint=node('span','premiumFocusHint'),action=node('button','premiumFocusAction'),feedback=node('output','premiumFeedback'),count=node('span','premiumCount');
 for(const b of [map,exit,action])b.type='button';
 reticle.setAttribute('aria-hidden','true');feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
 map.setAttribute('aria-expanded','false');map.setAttribute('aria-controls','miniMapPanel');map.onclick=()=>{const open=document.body.toggleAttribute('data-premium-map');map.setAttribute('aria-expanded',String(open));};
 exit.onclick=onExit;action.onclick=onAction;
 stage.append(el);document.body.setAttribute('data-premium-bookshop','');title.tabIndex=-1;title.focus({preventScroll:true});let timer;
 const copy=k=>premiumCopy(k,lang());
 return {update(focus,state){el.lang=lang();el.dir=lang()==='ar'?'rtl':'ltr';title.textContent=copy('title');map.textContent=copy('map');exit.textContent=copy('exit');count.textContent=(state?.order?.length||0)+'/3';
  const label=focus?.type==='exit'?copy('exit'):focus?.type==='terminal'?copy('terminal'):focus?.type==='resident'?copy('resident'):focus?.type==='object'?focus.station.label:null;
  hint.textContent=label||copy('explore');action.hidden=!label;action.textContent=focus?.type==='object'?copy('interact')+' · '+label:focus?.type==='resident'?copy('greet'):label||'';reticle.toggleAttribute('data-focus',!!label);
 },message(s){clearTimeout(timer);feedback.textContent=s;timer=setTimeout(()=>feedback.textContent='',3600);},
 dispose(){clearTimeout(timer);document.body.removeAttribute('data-premium-bookshop');document.body.removeAttribute('data-premium-map');el.remove();}};
}
