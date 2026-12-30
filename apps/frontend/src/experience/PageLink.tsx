import {Link, type LinkProps, useLocation} from 'react-router-dom'

// Keep website links in the website. Do not copy wallet callbacks or filters
// from the previous page. The game and explicit 3D destinations stay separate.
export function pageDestination(to:string, currentSearch:string) {
  if (!to.startsWith('/') || to.startsWith('//') || /^\/game(?:[/?#]|$)/.test(to)) return to
  const destination = new URL(to, 'https://xartists.art')
  const params = destination.searchParams
  if (!params.has('world') && params.get('view') !== 'immersive') {
    params.set('world', 'page')
  }
  const current = new URLSearchParams(currentSearch)
  const lang = current.get('lang')
  if (lang && !params.has('lang') && /^(fr|en|de|es|ru|uk|ar|zh)$/.test(lang)) params.set('lang', lang)
  if (current.get('lab') === '1' && !params.has('lab')) params.set('lab','1')
  return destination.pathname + destination.search + destination.hash
}

export function PageLink({to,...props}:LinkProps) {
  const {search} = useLocation()
  return <Link {...props} to={typeof to === 'string' ? pageDestination(to,search) : to}/>
}
