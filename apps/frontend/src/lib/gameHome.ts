// Only the public root, never callback/deep-link URLs, enters the game.
export function gameHomeTarget(pathname:string,search:string,hash:string):string|null{
 if(pathname!=='/'||hash)return null
 const params=new URLSearchParams(search)
 if([...params.keys()].some(k=>!['lang','world','view'].includes(k)))return null
 if(params.get('world')==='page'||params.get('view')==='page'||(params.has('view')&&params.get('view')!=='immersive')||(params.has('world')&&params.get('world')!=='3d'))return null
 const lang=params.get('lang')
 return '/game/'+(lang&&/^(fr|en|es|de|ru|uk|zh|ar)$/.test(lang)?'?lang='+lang:'')
}
