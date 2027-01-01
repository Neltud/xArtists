// Independent documentary route. No unlock and no permission derived from query/storage.
const PATHS=['/game/heritage/sacsay-survey/','/game/heritage/sacsay-survey/index.html'];
const ATLAS_LANGS=['fr','en','es','de','ru','uk','zh','ar'];
export function documentaryEntryMode(url){
 if(!url||url.username||url.password||!PATHS.includes(url.pathname))return 'blocked';
 if(url.origin==='https://xartists.art')return 'public-documentary';
 if(['http:','https:'].includes(url.protocol)&&['localhost','127.0.0.1','[::1]'].includes(url.hostname))return 'local-documentary';
 return 'blocked';
}
export function documentaryLocale(search){const q=new URLSearchParams(search),requested=q.get('lang');return requested==='fr'?'fr':ATLAS_LANGS.includes(requested)?'en':'fr';}
export function atlasReturnURL(search){const q=new URLSearchParams(search),atlas=q.get('atlasLang'),lang=ATLAS_LANGS.includes(atlas)?atlas:documentaryLocale(search);return '../world-atlas/?site=sacsayhuaman&lang='+lang;}
