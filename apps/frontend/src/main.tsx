import React,{lazy,Suspense,useEffect} from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter,useLocation } from 'react-router-dom'
import { restorePublicRoute } from './lib/publicRoutes'
import {gameHomeTarget,isModeHome,modeDestination} from './lib/gameHome'
import {modeHomeCopy} from './lib/modeHomeCopy'
import ModeChooser,{currentModeLanguage} from './ModeChooser'
// Critical contrast styles must remain in the root HTML entry for Pages.
import './pages/marketplace-page.css'
import './components/market/MerchCollectionPanel.css'
import './experience/nft-factory-wizard.css'

// The landing does not import provider, dApp, PWA, wallet, audio or 3D modules.
const DappRoot=lazy(()=>import('./DappRoot'))
restorePublicRoute()
function ModeRouter(){
 const {pathname,search,hash}=useLocation()
 const gameHome=gameHomeTarget(pathname,search,hash),lang=currentModeLanguage(search),c=modeHomeCopy(lang)
 useEffect(()=>{if(gameHome)window.location.replace(gameHome)},[gameHome])
 if(gameHome)return <main className="mode-home-loading" lang={lang}><a href={gameHome}>{c.gameAction}</a><a href={modeDestination('dapp',lang)}>{c.dappAction}</a></main>
 if(isModeHome(pathname,search,hash))return <ModeChooser/>
 return <Suspense fallback={<main className="mode-home-loading" lang={lang} role="status">{c.loading}</main>}><DappRoot/></Suspense>
}
const root = document.getElementById('root')
if (!root) throw new Error('root missing')
ReactDOM.createRoot(root).render(<React.StrictMode><BrowserRouter basename={import.meta.env.BASE_URL}><ModeRouter/></BrowserRouter></React.StrictMode>)
