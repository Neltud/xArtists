import {phrase} from '../i18n/phraseRuntime'
import type {Lang} from '../i18n/types'
// Original authored pack/art text has no invented translation. If the
// existing phrase catalogue covers it, use it; otherwise mark source French.
export function SourceText({value,lang}:{value:string;lang:Lang}){
 const translated=phrase(value,lang)
 return <span lang={translated===value?'fr':lang} dir={translated===value?'ltr':lang==='ar'?'rtl':'ltr'}>{translated}</span>
}
