import{experienceExtra}from'./atlas-experience-copy-eight.mjs';
import{atlasText}from'./atlas-locale.mjs';
import {documentaryLinkURL} from './cnr-survey-link.mjs';
import {inegiDocumentaryLinkURL} from './inegi-survey-link.mjs';

// Documentary viewers are independent of the story planner and its release gates.
const reliefLabels = {
 fr: ['Reliefs 3D documentaires', 'Teotihuacán', 'Sacsayhuamán'],
 en: ['Documentary 3D terrain', 'Teotihuacán', 'Sacsayhuamán'],
 es: ['Relieves 3D documentales', 'Teotihuacán', 'Sacsayhuamán'],
 de: ['Dokumentarische 3D-Reliefs', 'Teotihuacán', 'Sacsayhuamán'],
 ru: ['Документальные 3D-модели рельефа', 'Теотиуакан', 'Саксайуаман'],
 uk: ['Документальні 3D-моделі рельєфу', 'Теотіуакан', 'Саксайуаман'],
 zh: ['实测三维地形', '特奥蒂瓦坎', '萨克塞瓦曼'],
 ar: ['تضاريس ثلاثية الأبعاد موثّقة', 'تيوتيهواكان', 'ساكسايهوامان']
};
export function documentaryVisits(lang) {
 const locale = Object.hasOwn(reliefLabels, lang) ? lang : 'fr';
 const [heading, teo, sacsay] = reliefLabels[locale];
 return {
  heading, viewer: locale === 'fr' ? 'fr' : 'en',
  links: [
   {name: teo, href: inegiDocumentaryLinkURL(locale)},
   {name: sacsay, href: documentaryLinkURL(locale)}
  ]
 };
}

// One existing world map; the planner only selects existing catalogue cards.
// A story selection grants no mission credit, travel, purchase or film access.
import {bucegiLaunchURL} from './bucegi-portal.mjs';
const MODES=Object.freeze(['exploration','story']);
const UI_KEY='xartists-atlas-experience-v1';
export const SITE_IDS=Object.freeze(['gavrinis','locmariaquer','giza','bucegi','sacsayhuaman']);
const ROWS=Object.freeze([
 {id:'gavrinis',index:0,fr:'Gavrinis',en:'Gavrinis'},
 {id:'locmariaquer',index:1,fr:'Locmariaquer',en:'Locmariaquer'},
 {id:'giza',index:16,fr:'Gizeh',en:'Giza'},
 {id:'bucegi',index:22,fr:'Bucegi',en:'Bucegi'},
 {id:'sacsayhuaman',index:23,fr:'Sacsayhuamán',en:'Sacsayhuamán'}
].map(Object.freeze));
export function readExperience(search='',stored=null){
 const value=new URLSearchParams(search).get('experience');
 return MODES.includes(value)?value:value===null&&MODES.includes(stored)?stored:'exploration';
}
export function availableDestinations({bucegi=false,sacsay=false}={}){
 return ROWS.filter(r=>(r.id!=='bucegi'||bucegi===true)&&(r.id!=='sacsayhuaman'||sacsay===true));
}
// A future reviewed story adapter may associate approved public scene IDs
// with these site IDs; no manuscript, scene map or unlocked story is shipped.
export function isPlannerSite(id){return typeof id==='string'&&SITE_IDS.includes(id)}
const copy={
 fr:{heading:'Choisir une expérience',free:'Exploration',story:'Histoire',freeHint:'ART HUNTER · titre provisoire — explore librement la carte mondiale.',storyHint:'21 TERRES · titre provisoire — prépare ton aventure en choisissant un lieu virtuel. Le récit commun est en préparation ; cette sélection ne valide aucune étape.',plan:'Choisir une destination virtuelle',choose:'Choisir',selected:'Fiche ouverte sur la carte. Utilise son portail de visite.',back:'Retour à Culture City'},
 en:{heading:'Choose an experience',free:'Exploration',story:'Story',freeHint:'ART HUNTER · working title — explore the world map freely.',storyHint:'21 TERRES · working title — prepare your adventure by choosing a virtual destination. The shared story is in development; this selection completes no chapter.',plan:'Choose a virtual destination',choose:'Choose',selected:'Site card opened on the map. Use its visit portal.',back:'Return to Culture City'}
};
export async function mountExperience({doc=document,win=window}={}){
 if(doc.getElementById('atlasExperience'))return;
 const main=doc.querySelector('main'),sites=doc.getElementById('sites'),search=doc.getElementById('search'),details=doc.getElementById('details');
 if(!main||!sites||!search||!details)return;
 // The actual atlas module top-level fetch may still be pending.
 if(!sites.querySelector('.site[data-site="0"]'))await new Promise(resolve=>{const observer=new win.MutationObserver(()=>{if(sites.querySelector('.site[data-site="0"]')){observer.disconnect();resolve()}});observer.observe(sites,{childList:true});if(sites.querySelector('.site[data-site="0"]')){observer.disconnect();resolve()}});
 const lang=doc.documentElement.lang,c=copy[lang]??experienceExtra[lang];if(!c)throw Error('Untranslated atlas planner locale');
 let sacsay=false;
 // The certified portal module is imported only if its actual catalogue card exists.
 // In addition require the canonical public origin: never advertise a loopback candidate.
 if(win.location.origin==='https://xartists.art'&&sites.querySelector('.site[data-site="23"]')){
  try{const m=await import('./sacsay-portal.mjs');sacsay=m.missionLaunchURL('sacsayhuaman')=== '../sacsayhuaman/?mode=story'}catch{}
 }
 const destinations=availableDestinations({bucegi:Boolean(bucegiLaunchURL()),sacsay});
 const el=(tag,text,attrs={})=>{const e=doc.createElement(tag);if(text)e.textContent=text;for(const [k,v]of Object.entries(attrs))e.setAttribute(k,v);return e};
 const panel=el('section','',{id:'atlasExperience','aria-labelledby':'atlasExperienceTitle'}),title=el('h2',c.heading,{id:'atlasExperienceTitle'}),nav=el('div','',{role:'group','aria-label':c.heading}),hint=el('p','',{id:'atlasExperienceHint'}),plan=el('details','',{id:'atlasExperiencePlanner'}),summary=el('summary',c.plan),list=el('div','',{class:'experience-sites'}),status=el('p','',{role:'status',id:'atlasExperienceStatus'}),back=el('a',c.back,{href:'../../?lang='+lang,class:'experience-back'});
 const free=el('button',c.free,{type:'button','data-experience-mode':'exploration'}),story=el('button',c.story,{type:'button','data-experience-mode':'story'});
 const {heading, viewer, links} = documentaryVisits(lang);
 const playLabel = {fr:'Parcours 3D · décors artistiques',en:'3D trails · artistic settings',es:'Rutas 3D · recreaciones artísticas',de:'3D-Pfade · künstlerische Kulissen',ru:'3D-маршруты · художественные сцены',uk:'3D-маршрути · художні сцени',zh:'三维探索 · 艺术场景',ar:'مسارات ثلاثية الأبعاد · مشاهد فنية'};
 const play = el('nav','',{id:'atlasTrails','aria-labelledby':'atlasTrailsTitle'});
 play.append(el('strong',playLabel[lang],{id:'atlasTrailsTitle'}));
 for (const [i,site] of ['teotihuacan','sacsayhuaman'].entries()) {
  play.append(el('a',links[i].name,{href:'../trails/?site='+site+'&lang='+lang}));
 }
 const reliefs = el('nav', '', {id:'atlasReliefs', 'aria-labelledby':'atlasReliefsTitle'});
 const label = el('strong', heading, {id:'atlasReliefsTitle'});
 label.append(el('bdi', viewer.toUpperCase()));
 reliefs.append(label);
 for (const {name, href} of links) {
  reliefs.append(el('a', name, {href, hreflang:viewer}));
 }
 nav.append(free,story);plan.append(summary,list,status);panel.append(title,nav,hint,play,reliefs,plan,back);main.before(panel);
 let stored=null;try{stored=win.sessionStorage.getItem(UI_KEY)}catch{}
 const update=(mode,write=false)=>{
  panel.dataset.experience=mode;free.setAttribute('aria-pressed',String(mode==='exploration'));story.setAttribute('aria-pressed',String(mode==='story'));hint.textContent=mode==='story'?c.storyHint:c.freeHint;
  play.hidden=reliefs.hidden=mode!=='exploration';
  plan.open=mode==='story';status.textContent='';
  if(write){const url=new URL(win.location.href);url.searchParams.set('experience',mode);if(url.href!==win.location.href)win.history.pushState({...win.history.state,atlasExperience:mode},'',url);try{win.sessionStorage.setItem(UI_KEY,mode)}catch{}}
 };
 free.onclick=()=>update('exploration',true);story.onclick=()=>update('story',true);
 win.addEventListener('popstate',event=>{const mode=readExperience(win.location.search,event.state?.atlasExperience);update(mode);try{win.sessionStorage.setItem(UI_KEY,mode)}catch{}});
 for(const row of destinations){
  const button=el('button',(row[lang]??atlasText(lang,row.fr)),{type:'button','data-experience-site':row.id,'aria-label':c.choose+' '+(row[lang]??atlasText(lang,row.fr))});
  button.onclick=()=>{
   // Use actual atlas list selection; reset only its search filter, preserving map and progression.
   search.value='';search.dispatchEvent(new win.Event('input',{bubbles:true}));
   const actual=sites.querySelector('.site[data-site="'+row.index+'"]');if(!actual)return;
   actual.click();const heading=details.querySelector('h2');if(heading){heading.tabIndex=-1;heading.focus();heading.scrollIntoView({block:'nearest'});}status.textContent=c.selected;
  };list.append(button);
 }
 const initial=readExperience(win.location.search,stored);win.history.replaceState({...win.history.state,atlasExperience:initial},'');update(initial);
}
if(typeof document!=='undefined')mountExperience();
