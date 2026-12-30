import {useEffect} from 'react'
import {useLocation,useNavigate} from 'react-router-dom'
import {LANGS,type Lang} from './i18n/types'
import {isHomeLanguage,modeDestination,modeHomeHref} from './lib/gameHome'
import {modeHomeCopy} from './lib/modeHomeCopy'
import './mode-chooser.css'

export function currentModeLanguage(search:string):Lang{
 const query=new URLSearchParams(search).get('lang')
 if(isHomeLanguage(query))return query
 try{const saved=localStorage.getItem('xartists_lang');if(isHomeLanguage(saved))return saved}catch{}
 const browser=typeof navigator==='undefined'?'fr':navigator.language.toLowerCase().split('-')[0]
 return isHomeLanguage(browser)?browser:'fr'
}
function Mark({game}:{game:boolean}){
 return <svg viewBox="0 0 160 110" width="160" height="110" aria-hidden="true" focusable="false">{game?<g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d="M10 79 80 37 150 79 80 104Z" opacity=".45"/><path d="M19 72 80 21 141 72M35 83V67l45-37 45 37v16M80 30v74M19 72l61 32 61-32M53 62l27 17 27-17"/><path d="M80 6v20M74 12l6-6 6 6M16 40l14-10M130 30l14 10" opacity=".65"/><circle cx="80" cy="79" r="7" fill="currentColor" stroke="none" opacity=".6"/></g>:<g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><rect x="22" y="18" width="116" height="75" rx="8"/><path d="M22 36h116M57 36v57M69 51h54M69 65h40M69 79h27M34 50h12M34 63h12M34 76h12" opacity=".7"/><circle cx="34" cy="27" r="2" fill="currentColor"/><circle cx="41" cy="27" r="2"/><circle cx="48" cy="27" r="2"/><path d="M6 57h16M138 57h16M80 6v12M80 93v11" opacity=".45"/></g>}</svg>
}
export default function ModeChooser(){
 const {search}=useLocation(),navigate=useNavigate(),lang=currentModeLanguage(search),c=modeHomeCopy(lang),dir=LANGS.find(x=>x.id===lang)?.dir??'ltr'
 useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dir=dir},[lang,dir])
 function chooseLanguage(next:Lang){try{localStorage.setItem('xartists_lang',next)}catch{}navigate(modeHomeHref(next),{replace:true})}
 return <main className="mode-home" lang={lang} dir={dir} aria-labelledby="mode-home-title"><div className="mode-home-wrap">
  <header className="mode-home-header"><div className="mode-home-brand"><img src="/brands/xartists-dimension.svg" alt="" width="42" height="42"/><span>xArtists</span></div><label className="mode-home-language"><span>{c.language}</span><select value={lang} onChange={e=>{if(isHomeLanguage(e.target.value))chooseLanguage(e.target.value)}}>{LANGS.map(l=><option key={l.id} value={l.id} lang={l.id}>{l.native}</option>)}</select></label></header>
  <div className="mode-home-intro"><p className="mode-home-eyebrow">{c.eyebrow}</p><h1 id="mode-home-title">{c.title}</h1><p>{c.intro}</p></div>
  <div className="mode-home-choices"><a className="mode-home-card mode-home-game" href={modeDestination('game',lang)} aria-labelledby="mode-game-title mode-game-action" aria-describedby="mode-game-description"><div className="mode-home-visual"><span>{c.gameTag}</span><Mark game/></div><div className="mode-home-content"><h2 id="mode-game-title">{c.game}</h2><p className="mode-home-lead">{c.gameLead}</p><p id="mode-game-description">{c.gameDetail}</p><div className="mode-home-action" id="mode-game-action">{c.gameAction}<span aria-hidden="true">{dir==='rtl'?'←':'→'}</span></div></div></a>
  <a className="mode-home-card mode-home-dapp" href={modeDestination('dapp',lang)} aria-labelledby="mode-dapp-title mode-dapp-action" aria-describedby="mode-dapp-description"><div className="mode-home-visual"><span>{c.dappTag}</span><Mark game={false}/></div><div className="mode-home-content"><h2 id="mode-dapp-title">{c.dapp}</h2><p className="mode-home-lead">{c.dappLead}</p><p id="mode-dapp-description">{c.dappDetail}</p><div className="mode-home-action" id="mode-dapp-action">{c.dappAction}<span aria-hidden="true">{dir==='rtl'?'←':'→'}</span></div></div></a></div>
  <p className="mode-home-foot"><span aria-hidden="true">◆</span> {c.foot}</p>
 </div></main>
}
