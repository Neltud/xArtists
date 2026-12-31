// City-only return link. The verified heritage dependency city-locale.mjs stays
// byte-identical; this module neither changes the current route nor locale.
import {GAME_LOCALES,resolveGameLocale,localizeGameHref} from './city-locale.mjs';
const labels=Object.freeze({fr:'Accueil · Changer de mode',en:'Home · Switch mode',es:'Inicio · Cambiar de modo',de:'Startseite · Modus wechseln',ru:'Главная · Сменить режим',uk:'Головна · Змінити режим',zh:'首页 · 切换模式',ar:'الرئيسية · تبديل الوضع'});
export function modeHomeLinkState(search,stored,origin){
 const selection=resolveGameLocale(search,stored),lang=selection.lang;
 return {lang,dir:GAME_LOCALES.find(l=>l.id===lang)?.dir||'ltr',text:labels[lang]||labels.fr,href:localizeGameHref('/',selection,origin)};
}
export function mountModeHomeLink({document,location,storage,Observer}){
 const link=document.getElementById('modeHomeLink');if(!link)return null;
 const sync=()=>{let saved=null;try{saved=storage()?.getItem('xartists_lang')}catch{}const state=modeHomeLinkState(location.search,saved,location.origin);link.lang=state.lang;link.dir=state.dir;link.textContent=state.text;link.setAttribute('href',state.href);return state;};
 sync();const observer=new Observer(sync);observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-game-locale']});return {sync,dispose:()=>observer.disconnect()};
}
if(typeof document!=='undefined')mountModeHomeLink({document,location:window.location,storage:()=>window.localStorage,Observer:MutationObserver});
