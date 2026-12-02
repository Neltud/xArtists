/**
 * Public, read-only release evidence. Every probe is independent and nullable.
 * "observed" means an endpoint answered; it NEVER grants signing, money,
 * trading, mint, mailbox or commercial rights.
 */
import {validateArchive} from './dailyArchive.mjs'
const CANONICAL_API='https://api.xartists.art'
const RUNTIME_API='https://xartists-access-api.onrender.com'
const API_HOSTS=new Set(['api.xartists.art','xartists-access-api.onrender.com'])
const API_PATHS=Object.freeze({
  api:'/v1/ops/build-info',
  health:'/health',
  catalog:'/v1/commercial/catalog',
  studio:'/v1/ops/studio-store/status',
  xorus:'/v1/xorus/analysis',
})
const STUDIO_ORIGIN='https://br-sparkling-breeze-bh8gp2jl-studio.compute.c-10.eu-central-1.aws.neon.tech'
const X_ORUS_NETWORK='https://br-steep-sun-bab7l93p-xorushub.compute.c-8.eu-central-1.aws.neon.tech/v1/xorus/network-status'
const SHA=/^[a-f0-9]{40}$/
const shaOf=x=>typeof x?.source_sha==='string'&&SHA.test(x.source_sha)?x.source_sha:null
const asObject=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:null
const row=(key,title,state,detail,issue=null)=>Object.freeze({key,title,state,detail,issue})
const sourceLabel=s=>s?s.slice(0,12)+'…':'indisponible'

export function interpretReleaseEvidence(input={},now=Date.now()) {
  const site=asObject(input.site),api=asObject(input.api)
  const health=asObject(input.health),catalog=asObject(input.catalog)
  const studio=asObject(input.studio),xorus=asObject(input.xorus)
  const studioHealth=asObject(input.studioHealth),studioConfig=asObject(input.studioConfig),network=asObject(input.network)
  const studioRuntime=studioHealth?.ok===true&&studioHealth.service==='xartists-studio-neon'&&!!shaOf(studioHealth)&&studioHealth.mint_requires_artist_signature===true&&studioHealth.commerce_enabled===false&&typeof studioHealth.studio_upload_enabled==='boolean'
  const studioPair=studioRuntime&&studioConfig?.ok===true&&studioConfig.enabled===studioHealth.studio_upload_enabled&&studioConfig.pilot_images_only===true&&studioConfig.maxImageMiB===2&&studioConfig.maxVideoMiB===0&&studioConfig.maxAudioMiB===0&&studioConfig.maxModelMiB===0&&studioConfig.modelEnabled===false&&studioConfig.mint_requires_artist_signature===true&&(studioConfig.enabled?['pinata_ipfs','filebase_ipfs'].includes(studioConfig.provider):studioConfig.provider==='disabled')
  const observed=Date.parse(network?.checked_at||'')
  const networkFresh=network?.ok===true&&network.schema==='xorus_network_status/v1'&&network.mode==='read_only'&&network.execution_authorized===false&&network.executable===false&&network.signing_authorized===false&&network.trading_enabled===false&&network.payment_authorized===false&&network.custody_enabled===false&&network.independently_verified_market_signals===0&&SHA.test(network.receipt_source_sha||'')&&Number.isFinite(observed)&&observed<=now&&now-observed<=30*60000&&Array.isArray(network.agents)&&network.agents.length===2&&['multiversx','solana'].every(name=>network.agents.filter(a=>a?.network===name).length===1)&&network.agents.every(a=>a.status==='unavailable'||(a.status==='observed'&&Number.isSafeInteger(a.finalized_height)&&a.finalized_height>0&&Number.isFinite(Date.parse(a.source_data_at))&&Date.parse(a.source_data_at)<=observed+5000&&observed-Date.parse(a.source_data_at)<=150000))
  let daily=null
  try{const editions=validateArchive(input.daily);if(editions.every(e=>Date.parse(e.publishedAt)<=now))daily=editions}catch{}
  const siteSha=shaOf(site),apiSha=shaOf(api)
  const sameSha=siteSha!==null&&apiSha!==null&&siteSha===apiSha
  const reach=asObject(input.apiReachability)
  const canonicalUp=reach?.canonical===true
  const runtimeUp=reach?.runtime===true
  const healthValid=health?.ok===true&&health?.service==='access-api'
  const catalogValid=catalog?.ok===true&&catalog?.schema==='xartists_public_commercial_catalog/v1'
  const paperXorus=xorus?.ok===true&&xorus?.report?.schema==='xorus_analysis/v2'
  const studioSchema=studio?.ok===true&&studio?.table_ready===true
  const sessionsDeclared=catalogValid&&catalog.walletless_account_session_enabled===true
  // Runtime flags can be booleans, numeric 0/1, or environment strings.
  // A live execution signal is an *alert*, never proof of an authorized launch.
  const enabled=value=>value===true||value===1||value==='1'||value==='true'
  const flagsRisk=Boolean(
    (healthValid&&(
      enabled(health.paybox_checkout_enabled)||
      enabled(health.mint_live_enabled)||
      enabled(health.lia_live_trading)||
      health.mint_dry_run===false||
      enabled(health.auction_enabled)
    ))||
    // A risky catalog flag is worth reporting even if health fails or
    // the catalog schema is malformed. It never authorizes commerce.
    (catalog&&(
      enabled(catalog.billing_checkout_enabled)||
      enabled(catalog.contract_purchase_enabled)||
      enabled(catalog.mint_enabled)||
      enabled(catalog.sale_open)
    ))
  )
  return Object.freeze({
    observedAt:null, // Caller owns observation timestamp, not server publication time.
    sourceSha:siteSha,
    backendSha:apiSha,
    matchingBuilds:sameSha,
    unsafeFlagReported:flagsRisk,
    canonicalApiReachable:canonicalUp,
    apiHost:canonicalUp?'api.xartists.art':runtimeUp?'xartists-access-api.onrender.com':null,
    rows:Object.freeze([
      row('site','Site public',siteSha?'observed':'unknown',
        siteSha?'SHA déclaré : '+sourceLabel(siteSha):'Aucun build-info public valide'),
      row('backend','API xArtists',apiSha&&healthValid?'observed':'unknown',
        apiSha&&healthValid?'SHA déclaré : '+sourceLabel(apiSha):'Identité du runtime non attestée'),
      row('deployment','Versions site / API',sameSha?'observed':'unknown',
        sameSha?'Même SHA déclaré (pas une homologation commerciale)':
          siteSha&&apiSha?'SHA différents : déploiements non synchronisés ou autonomes':
          'Comparaison impossible sans deux identifiants valides'),
      row('cutover','Nom api.xartists.art',canonicalUp?'partial':runtimeUp?'blocked':'unknown',
        canonicalUp?'Le nom canonique a répondu en lecture seule. Aucun paiement, mint ou trading n’est ouvert par cette réponse.':
          runtimeUp?'api.xartists.art injoignable. Lecture seule de l’hôte Render déjà publié. Ce n’est pas une bascule DNS.':
          'Ni le nom canonique ni l’hôte Render public n’ont répondu.'),
      row('xorus','Analyse xOrus',paperXorus?'observed':'unknown',
        paperXorus?'Rapport serveur consultable · PAPER, fraîcheur et vérification indépendante non attestées':
          'Rapport serveur non disponible ou schéma invalide',548),
      row('network','xOrus · observations réseau',networkFresh?'observed':'unknown',networkFresh?'Reçu technique récent · '+network.agents.filter(a=>a.status==='observed').length+'/2 réseaux observés · aucun signal de marché attesté':'Reçu absent, expiré ou non conforme'),
      row('daily','xArtists DAILY',daily===null?'unknown':daily.length?'observed':'partial',daily===null?'Archive non disponible ou non conforme':daily.length?daily.length+' édition(s) structurellement valides · dernière : '+daily[0].date:'Archive publique accessible, aucune édition publiée'),
      row('accounts','Comptes sans wallet',sessionsDeclared&&healthValid&&health.walletless_account_session_enabled===true?'partial':'blocked',
        sessionsDeclared&&healthValid&&health.walletless_account_session_enabled===true?
          'Configuration session annoncée ; login OTP réel non certifié':'Session de compte non prouvée en production',465),
      row('mail','Boîtes @xartists.art','blocked',
        'Provisionnement et accès IMAP/JMAP réels non certifiés ; hello@ non vérifié',582),
      row('xportal','Connexion xPortal','blocked',
        'Origines Reown, QR et session volontaire publique non attestés',506),
      row('studio','Studio / IPFS',studioPair||studioSchema?'partial':'blocked',
        studioPair?'Service Neon '+sourceLabel(shaOf(studioHealth))+' · '+(studioConfig.enabled?'upload annoncé : '+studioConfig.provider:'upload désactivé')+' · recette et conservation non certifiées':
        studioSchema?'Schéma du stockage déclaré ; CID, upload, média et restauration non certifiés':
          'Stockage Studio non prouvé par les sondes',281),
      row('market','Marketplace NFT','blocked',
        'Un catalogue ou un historique ne prouvent pas un nouveau listing puis achat et réception',428),
      row('factory','NFT Factory / distributeurs','blocked',
        'Préparation locale et signature individuelle disponibles dans le code ; livraison réelle, droits et distributeur audité non certifiés',428),
      row('gallery','Galerie 3D / expositions','blocked',
        'Constructeur présent dans le code ; publication serveur, droits d’exposition et vente non certifiés',393),
      row('physical','Œuvres physiques / custody','blocked',
        'Paiement, transporteur, réception signée et revue humaine restent des preuves distinctes',281),
      row('art_id','xArt-ID / provenance','blocked',
        'Empreinte ou similarité ne certifie ni authenticité, ni provenance, ni absence de vol ; revue humaine requise',324),
      row('trailer','Trailer xArtists','blocked',
        'Captures réelles desktop/mobile, droits promotionnels et fichiers MP4 finaux non certifiés'),
      row('fiat','Paiement / abonnements','blocked',
        'Webhook, règlement, droits et révocation de bout en bout non certifiés',548),
      row('chains','Solana / bridge / trading','blocked',
        'Aucune exécution, signature ni livraison interchaîne certifiée',391),
    ]),
  })
}
export async function fetchPublicReleaseEvidence({siteBase,apiBase,fetchImpl=fetch,signal}={}) {
  if(typeof fetchImpl!=='function')throw new TypeError('fetch_required')
  const site=typeof siteBase==='string'?new URL(siteBase):null
  if(!site||site.protocol!=='https:'||site.username||site.password)throw new TypeError('invalid_release_probe_origin')
  const pinned=readonlyApiOrigin(apiBase)
  const order=pinned===RUNTIME_API?[RUNTIME_API]:[CANONICAL_API,RUNTIME_API]
  const fixed={
    site:new URL('build-info.json',site).href,
    studioHealth:STUDIO_ORIGIN+'/health',
    studioConfig:STUDIO_ORIGIN+'/v1/studio/media/config',
    network:X_ORUS_NETWORK,
    daily:new URL('data/daily/editions.json',site).href,
  }
  async function read(url) {
    try{
      const response=await fetchImpl(url,{method:'GET',cache:'no-store',credentials:'omit',
        redirect:'error',signal:signal||AbortSignal.timeout(9000)})
      if(!response?.ok)return null
      const value=await response.json()
      return Array.isArray(value)?value:asObject(value)
    }catch{return null}
  }
  const apiKeys=Object.keys(API_PATHS)
  const firstWave=[
    fixed.site,
    ...apiKeys.map(key=>order[0]+API_PATHS[key]),
    fixed.studioHealth,fixed.studioConfig,fixed.network,fixed.daily,
  ]
  const first=await Promise.all(firstWave.map(read))
  const raw={
    site:first[0],
    studioHealth:first[apiKeys.length+1],
    studioConfig:first[apiKeys.length+2],
    network:first[apiKeys.length+3],
    daily:first[apiKeys.length+4],
  }
  const reach={canonical:false,runtime:false}
  apiKeys.forEach((key,i)=>{
    raw[key]=first[i+1]
    if(raw[key]){
      if(order[0]===CANONICAL_API)reach.canonical=true
      else reach.runtime=true
    }
  })
  if(order.length===2){
    const missing=apiKeys.filter(key=>!raw[key])
    if(missing.length){
      const retry=await Promise.all(missing.map(key=>read(RUNTIME_API+API_PATHS[key])))
      missing.forEach((key,i)=>{
        if(retry[i]){raw[key]=retry[i];reach.runtime=true}
      })
    }
  }
  return {...interpretReleaseEvidence({...raw,apiReachability:reach}),observedAt:new Date().toISOString()}
}
function readonlyApiOrigin(input){
  if(input==null||input==='')return null
  let u
  try{u=new URL(input)}catch{throw new TypeError('invalid_release_probe_origin')}
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash||
    !API_HOSTS.has(u.hostname)||!['','/'].includes(u.pathname))
    throw new TypeError('invalid_release_probe_origin')
  return u.origin
}
