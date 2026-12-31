import {LANGS, type Lang} from '../i18n/types'

export function isHomeLanguage(value: string | null): value is Lang {
 return LANGS.some(language => language.id === value)
}

// Only a bare root or a single recognized language parameter starts the chooser.
// Unknown queries, callback fragments, duplicate parameters and deep links keep
// the existing dApp routing path; there is no remembered mode or auto redirect.
export function isModeHome(pathname: string, search: string, hash: string): boolean {
 if (pathname !== '/' || hash) return false
 const entries = [...new URLSearchParams(search).entries()]
 return entries.length === 0 || (entries.length === 1 && entries[0][0] === 'lang' && isHomeLanguage(entries[0][1]))
}

// Preserve explicitly requested legacy immersive roots and retired world
// aliases. `page` still wins; callbacks/unknown queries stay with the dApp.
export function gameHomeTarget(pathname:string,search:string,hash:string):string|null{
 const legacyWorldAlias=/^\/(?:hub\/?|slot(?:\/.*)?)$/i.test(pathname)
 if((pathname!=='/'&&!legacyWorldAlias)||hash)return null
 const params=new URLSearchParams(search)
 if([...params.keys()].some(k=>!['lang','world','view'].includes(k)))return null
 if(params.get('world')==='page'||params.get('view')==='page'||(params.has('view')&&params.get('view')!=='immersive')||(params.has('world')&&params.get('world')!=='3d'))return null
 if(!legacyWorldAlias&&params.get('view')!=='immersive'&&params.get('world')!=='3d')return null
 const lang=params.get('lang')
 return '/game/'+(isHomeLanguage(lang)?'?lang='+lang:'')
}
export function modeHomeHref(lang:Lang){return '/?lang='+lang}
export function modeDestination(mode:'game'|'dapp',lang:Lang){return mode==='game'?'/game/?lang='+lang:'/?view=page&lang='+lang}
