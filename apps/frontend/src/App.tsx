import {localizeChild as xaLocalize, renderChild as xaRender} from './i18n/phraseRuntime'
import {useEffect,useState,lazy,Suspense} from 'react'
import {Navigate,Route,Routes,useLocation} from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import {gameHomeTarget} from './lib/gameHome'
import PlaylistPlayerModal from './components/PlaylistPlayerModal'
import {useI18n} from './i18n/I18nContext'
import AssetDrawer from './components/ui/AssetDrawer'
import {OPEN_ASSETS_EVENT} from './lib/walletEvents'
import WebglPauseBridge from './components/WebglPauseBridge'
import {ExperienceProvider} from './experience/state'
import Shell from './experience/Shell'
import {groups,modules} from './experience/modules'
import {Home,GroupPage,ModulePage,Directory,NotFound,ArtworkDetail,Loader} from './experience/Pages'
import PublicRoadmap from './experience/PublicRoadmap'
import './experience/experience.css'
import './experience/public-finish.css'
import './experience/drive-art.css'
import './experience/mobile-contrast-fixes.css'
import './experience/commercial-visual-polish.css'
import './experience/museum-a11y.css'
// Keep the market's critical contrast styles in the eager bundle: the page is lazy.
import './pages/marketplace-page.css'
import './experience/workspaces.css'
import './experience/reference-v2.css'
import './experience/reference-art-gallery.css'
import './experience/reference-studio-editor.css'
import './experience/clarity-first.css'
import './experience/action-workspaces.css'
import './experience/finishing-motion.css'
import './experience/editorial-v3.css'
import './experience/classic-clarity.css'

const PackLandingPage = lazy(() => import('./pages/PackLandingPage'))
const HousePage = lazy(() => import('./pages/HousePage'))
const CommercialLaunchPage = lazy(() => import('./pages/CommercialLaunchPage'))

function Alias({to}:{to:string}){const location=useLocation();const params=new URLSearchParams(location.search);if(location.pathname==='/legal/terms')params.set('tab','terms');return <Navigate to={{pathname:to,search:params.toString()?'?'+params.toString():'',hash:location.hash}} replace/>}

export default function App(){const {lang}=useI18n();const {pathname,search,hash}=useLocation();const gameHome=gameHomeTarget(pathname,search,hash);useEffect(()=>{if(gameHome)window.location.replace(gameHome)},[gameHome]);const [assetsOpen,setAssetsOpen]=useState(false);useEffect(()=>{const open=()=>setAssetsOpen(true);window.addEventListener(OPEN_ASSETS_EVENT,open);return()=>window.removeEventListener(OPEN_ASSETS_EVENT,open)},[]);if(gameHome)return <main aria-label="xArtists"><a href={gameHome}>Entrer dans xArtists</a><a href="/?view=page">Mode classique</a></main>;return <ErrorBoundary><ExperienceProvider><WebglPauseBridge/><Shell><Routes><Route path="/" element={<Home/>}/>{xaRender(groups.map(group=><Route key={group} path={'/'+group} element={<GroupPage group={group}/>}/>))}<Route path="/maison" element={<Suspense fallback={<Loader/>}><HousePage/></Suspense>}/><Route path="/offres" element={<Suspense fallback={<Loader/>}><CommercialLaunchPage/></Suspense>}/><Route path="/offers" element={<Alias to="/offres"/>}/><Route path="/manifesto" element={<Alias to="/maison"/>}/><Route path="/house" element={<Alias to="/maison"/>}/><Route path="/directory" element={<Directory/>}/><Route path="/roadmap" element={<PublicRoadmap/>}/><Route path="/feuille-de-route" element={<Alias to="/roadmap"/>}/><Route path="/sitemap" element={<Alias to="/directory"/>}/><Route path="/explore/artwork/:identifier" element={<ArtworkDetail/>}/><Route path="/packs/:packId" element={<Suspense fallback={<Loader/>}><PackLandingPage/></Suspense>}/><Route path="/intelligence/agents/:packId" element={<Suspense fallback={<Loader/>}><PackLandingPage/></Suspense>}/>{xaRender(modules.flatMap(m=>[<Route key={m.id} path={m.path} element={<ModulePage module={m}/>}/>,...m.aliases.map(alias=><Route key={alias} path={alias} element={<Alias to={m.path}/>}/>)]))}<Route path="/hub" element={<Alias to="/"/>}/><Route path="/slot/*" element={<Alias to="/"/>}/><Route path="*" element={<NotFound/>}/></Routes></Shell><PlaylistPlayerModal lang={lang}/><AssetDrawer open={assetsOpen} onClose={()=>setAssetsOpen(false)}/></ExperienceProvider></ErrorBoundary>}
