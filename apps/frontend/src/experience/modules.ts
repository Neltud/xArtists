import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import { normalizePublicPath } from '../lib/publicRoutes'
// Critical $TRO landing-page styles must be available before lazy route resolution.
// Avoid a separate CSS-preload failure on direct Pages / Render deep links.
import '../pages/troCrosschain.css'
// Creator Studio must remain styled on direct canonical /create/studio URLs.
// Load its small, light-first stylesheet before any lazy StudioPage chunk.
import '../styles/creator-studio-light.css'
// Lab must not request a separately hashed CSS chunk on direct /lab deep links.
// Load this tiny stylesheet eagerly before the lazy LabPage module resolves.
import '../pages/lab-page.css'
// RWA uses PublicDisclosure; preload its styles in the entry bundle rather than
// depending on a lazy CSS chunk on direct public catalogue links.
import '../components/publicDisclosure.css'
// $TRO sale is informational and essential: bundle it eagerly to avoid stale
// lazy-chunk preload errors across direct GitHub Pages and PWA deep links.
import TroCrosschainPage from '../pages/TroCrosschainPage'
export type Group = 'explore' | 'create' | 'intelligence' | 'finance' | 'workspace'
export type Module = { id: string; path: string; aliases: string[]; label: string; group: Group; icon: string; page: LazyExoticComponent<ComponentType<any>>; tags: string[]; load: ()=>Promise<any> }
const module = (id:string,path:string,aliases:string[],label:string,group:Group,icon:string,page:()=>Promise<any>,tags:string[]=[]):Module => ({id,path,aliases,label,group,icon,page:lazy(page),tags,load:page})
export const modules:Module[] = [
  module('world-rights','/create/world-rights',['/world-rights','/plugins/xa-world-rights','/xrights','/create/xrights'],'xRights · Licences & Royalties','create','shield',()=>import('../pages/WorldRightsPage'),['Licences','Royalties','Social','Plugin']),
  module('app','/app',['/install','/mobile'],'appAccess','workspace','globe',()=>import('../pages/DappAccessPage'),['xPortal','iOS','Android','PWA']),
  module('maison','/explore/maison',[],'maison','explore','museum',()=>import('../pages/MaisonHubPage'),['Art','Curation','RWA']),
  module('daily','/explore/daily',['/daily','/daily/archive'],'xArtists DAILY','explore','book',()=>import('../pages/DailyPage'),['Art','News','Editorial','NFT']),
  module('museum','/explore/museum',['/museum','/gallery'],'museum','explore','museum',()=>import('../pages/MuseumPage'),['3D','WebGL','NFT']),
  module('auction','/explore/auction',['/auction','/encheres'],'auction','explore','market',()=>import('../pages/AuctionPage'),['RWA','Auction','NFT']),
  module('rwa','/explore/rwa',['/rwa','/rwa_catalog'],'rwa','explore','cube',()=>import('../pages/RwaCatalogPage'),['RWA','NFC']),
  module('market','/explore/market',['/market','/marketplace','/market-place'],'market','explore','market',()=>import('../pages/MarketplacePage'),['NFT','RWA','SFT']),
  module('tours','/explore/tours',['/tours','/agents/voyage','/intelligence/voyage'],'tours','explore','globe',()=>import('../pages/ArtToursPage'),['Art','Culture']),
  module('analytics','/explore/analytics',['/market/analytics'],'analytics','explore','chart',()=>import('../pages/MarketAnalyticsPage'),['NFT','EGLD']),
  module('editions','/explore/editions',['/editions'],'editions','explore','layers',()=>import('../pages/Editions'),['SFT','Art']),
  module('venues','/explore/venues',['/venues'],'venues','explore','museum',()=>import('../pages/VenuePage'),['Art','RWA']),
  module('studio','/create/studio',['/studio'],'studio','create','create',()=>import('../pages/StudioPage'),['NFT','RWA','Mint']),
  module('gallery-builder','/create/gallery',['/gallery/create','/exposition','/exhibitions/create'],'Galerie 3D · Expositions','create','museum',()=>import('../pages/CreatorGalleryPage'),['Artistes','Galeries','Vendeurs','3D','Exposition']),
  module('nft-factory','/create/nft-factory',['/nft-factory','/distributeurs','/create/distributors'],'NFT Factory · Distributeurs','create','create',()=>import('../pages/NftDistributorPage'),['Art Generator','Calques','NFT','Distributeurs','PAPER']),
  module('twin','/create/digital-twin',['/digital-twin'],'twin','create','cube',()=>import('../pages/DigitalTwinPage'),['RWA','3D']),
  module('academy','/create/academy',['/tca','/classroom'],'academy','create','book',()=>import('../pages/TcaGatePage'),['TCA','Sfumato']),
  module('ads','/create/visibility',['/ads'],'ads','create','globe',()=>import('../pages/AdsPage'),['Art','Media']),
  module('lia','/intelligence/xorus',['/lia','/intelligence/lia','/xorus'],'xOrus · Intelligence','intelligence','orb',()=>import('../pages/XorusPage'),['xOrus','AI','Paper']),
  module('agents','/intelligence/agents',['/agents','/packs'],'agents','intelligence','agents',()=>import('../pages/AgentsPage'),['Pulse','Yield','Sentinel']),
  module('command','/intelligence/command',['/command-center','/command','/cc'],'command','intelligence','command',()=>import('../pages/CommandCenterPage'),['xOrus','AI','Ops']),
  module('lightning','/intelligence/lightning',['/agents/lightning'],'lightning','intelligence','bolt',()=>import('../pages/LightningAgentPage'),['AI','Lightning']),
  module('lab','/intelligence/lab',['/lab','/labo'],'Laboratoire · Lab','intelligence','chart',()=>import('../pages/LabPage'),['Simulation','Agents','Network','Paper']),
  module('simulation','/intelligence/simulation',['/simulation','/sim'],'simulation','intelligence','chart',()=>import('../pages/SimulationRoute'),['Paper','Lab']),
  module('entities','/intelligence/network',['/entities','/entity'],'entities','intelligence','network',()=>import('../pages/EntityRoute'),['xOrus','Network']),
  module('trading','/finance/trading',['/trading'],'trading','finance','chart',()=>import('../pages/TradingPage'),['EGLD','Trade']),
  module('tro','/finance/tro',['/tro'],'tro','finance','coin',()=>import('../pages/TroPage'),['TRO','Token']),
  module('tro-crosschain','/finance/tro/sale',['/tro/sale','/buy-tro','/tro/bridge','/solana/tro'],'$TRO · Achat & Solana','finance','coin',()=>Promise.resolve({default:TroCrosschainPage}),['$TRO','Bridge','Solana','MultiversX','Sale']),
  module('staking','/finance/staking',['/staking'],'staking','finance','layers',()=>import('../pages/StakingPage'),['TRO','NFT','Stake']),
  module('liquidity','/finance/liquidity',['/lp'],'liquidity','finance','layers',()=>import('../pages/LPPoolsPage'),['LP','DeFi']),
  module('hatom','/finance/hatom',['/hatom'],'hatom','finance','orb',()=>import('../pages/HatomPage'),['HTM','sEGLD','DeFi']),
  module('burnify','/finance/burnify',['/burnify'],'burnify','finance','bolt',()=>import('../pages/BurnifyPage'),['Burn','DeFi']),
  module('dao','/finance/governance',['/dao'],'dao','finance','network',()=>import('../pages/DaoPage'),['DAO','TRO']),
  module('sale','/finance/sale',['/sale'],'sale','finance','coin',()=>import('../pages/SalePage'),['TRO','EGLD']),
  module('tip','/finance/support',['/tip'],'tip','finance','heart',()=>import('../pages/TipPage'),['EGLD','TRO']),
  module('wallet','/workspace/wallet',['/wallet'],'wallet','workspace','wallet',()=>import('../pages/WalletPage'),['xPortal','WalletConnect']),
  module('portfolio','/workspace/portfolio',['/portfolio'],'portfolio','workspace','layers',()=>import('../pages/PortfolioPage'),['NFT','EGLD','TRO']),
  module('packs','/workspace/agents',['/my-packs','/salles'],'packs','workspace','agents',()=>import('../pages/MyPacksPage'),['Pulse','Yield','Sentinel']),
  module('account','/workspace/account',['/account','/compte'],'Mon compte · Email','workspace','user',()=>import('../pages/AccountPage'),['Email','OTP','Compte sans wallet']),
  module('identity','/workspace/identity',['/identity'],'identity','workspace','user',()=>import('../pages/IdentityPage'),['Profile','Identity']),
  module('payments','/workspace/payments',['/payments'],'payments','workspace','clock',()=>import('../pages/PaymentHistory'),['EGLD','History']),
  module('history','/workspace/history',['/history'],'history','workspace','clock',()=>import('../pages/HistoryPage'),['History','xOrus']),
  module('status','/workspace/status',['/go-live'],'status','workspace','shield',()=>import('../pages/GoLivePage'),['Mainnet','SC']),
  module('legal','/legal',['/legal/terms','/mentions-legales'],'legal','workspace','shield',()=>import('../pages/LegalPage'),['Terms','Legal']),
  module('guide','/guide',['/demo'],'help','explore','book',()=>import('../pages/DemoTourPage'),['Demo','Guide']),
]
export const groups:Group[]=['explore','create','intelligence','finance','workspace']
export function findModule(path:string){const normalized=normalizePublicPath(path);return modules.find(m=>m.path===normalized||m.aliases.includes(normalized))}


// Route aliases and secondary pages share a physical address in the canonical city.
const SPATIAL_HUBS:Record<string,string>={
 '/explore':'museum','/create':'studio','/intelligence':'lia','/finance':'dao','/workspace':'account',
 '/maison':'maison','/manifesto':'maison','/house':'maison','/offres':'sale','/offers':'sale',
 '/directory':'guide','/sitemap':'guide','/roadmap':'status','/feuille-de-route':'status',
}
export function findSpatialModule(path:string):Module|undefined{
 const direct=findModule(path)
 if(direct)return direct
 const normalized=normalizePublicPath(path)
 const id=Object.prototype.hasOwnProperty.call(SPATIAL_HUBS,normalized)?SPATIAL_HUBS[normalized]:
  /^\/(?:packs|intelligence\/agents)\/(pulse|yield|sentinel)$/.test(normalized)?'agents':
  /^\/explore\/artwork\/[^/]+$/.test(normalized)?'museum':undefined
 return id?modules.find(m=>m.id===id):undefined
}
