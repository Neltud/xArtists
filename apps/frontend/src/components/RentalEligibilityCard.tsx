import {useEffect,useRef,useState} from 'react'
import {useI18n} from '../i18n/I18nContext'
import {rentalCopy} from '../experience/rentalCopy'
import {useWallet} from '../context/WalletContext'
import {requestOpenConnect} from '../lib/walletEvents'
import {getAccessApiBase} from '../lib/stripe'
import {getAccessToken} from '../lib/accessSession'
import {ensureSimplePaperToken} from '../lib/liaSimple'
import {rentalEligibilityBase,requestRentalEligibility,type RentalEligibilityResult,type RentalPlacement} from '../lib/rentalEligibility.mjs'

type View = RentalEligibilityResult | {status:'idle'|'checking'}


export default function RentalEligibilityCard({placement}:{placement:RentalPlacement}){
  const {lang}=useI18n()
  const {connected,address,canAttemptSign}=useWallet()
  const key=connected&&address?address.toLowerCase()+':'+placement:''
  const current=useRef(key);current.current=key
  const active=useRef<AbortController|null>(null)
  const [record,setRecord]=useState<{key:string,view:View}>({key:'',view:{status:'idle'}})
  const view:View=record.key===key&&(record.view.status!=='eligible'||Date.now()-record.view.checkedAt<60000)?record.view:{status:'idle'}
  const eligible=view.status==='eligible'
  const title=rentalCopy(lang,placement==='gallery_wall'?'wall':'advertising')
  const inGame=typeof window!=='undefined'&&window.self!==window.top
  const classic=placement==='gallery_wall'?'/create/gallery/?view=page':'/create/visibility/?view=page'
  useEffect(()=>{
    active.current?.abort();active.current=null
    setRecord({key,view:{status:'idle'}})
    return ()=>{active.current?.abort();active.current=null}
  },[key])
  useEffect(()=>{
    if(view.status!=='eligible')return
    const timer=setTimeout(()=>setRecord(prev=>prev.key===key&&prev.view===view?{key,view:{status:'idle'}}:prev),
      Math.max(0,60000-(Date.now()-view.checkedAt)))
    return ()=>clearTimeout(timer)
  },[view,key])
  async function check(){
    if(!connected||!address){requestOpenConnect();return}
    const api=getAccessApiBase(),allowDev=Boolean(import.meta.env.DEV)
    if(!rentalEligibilityBase(api,allowDev)){setRecord({key,view:{status:'unavailable'}});return}
    if(!canAttemptSign&&!getAccessToken(address)){setRecord({key,view:{status:'auth_required'}});requestOpenConnect();return}
    active.current?.abort()
    const controller=new AbortController();active.current=controller
    setRecord({key,view:{status:'checking'}})
    const stillCurrent=()=>!controller.signal.aborted&&current.current===key&&active.current===controller
    try{
      // Existing short-lived SIWX wallet session only. User clicked to request
      // authentication; this never signs a blockchain transaction or a lease.
      const token=await ensureSimplePaperToken(address)
      if(!stillCurrent())return
      if(!token){setRecord({key,view:{status:'auth_required'}});return}
      const next=await requestRentalEligibility({base:api,allowDev,placement,token,signal:controller.signal})
      if(stillCurrent())setRecord({key,view:next})
    }catch{if(stillCurrent())setRecord({key,view:{status:'unavailable'}})}
    finally{if(active.current===controller)active.current=null}
  }
  return <section className="rounded-xl border border-[color:var(--xa-border)] bg-[color:var(--xa-panel)] p-4 space-y-3" data-testid={'rental-eligibility-'+placement}>
    <header>
      <p className="text-xs opacity-70 uppercase tracking-wider">Black Art Pass · MultiversX</p>
      <h2 className="text-base font-semibold">{title} · {rentalCopy(lang,'eligibility')}</h2>
      <p className="text-sm opacity-80">{rentalCopy(lang,'ownershipCheck')}</p>
    </header>
    <p role="status" aria-live="polite" data-rental-status={view.status} className="text-sm">{rentalCopy(lang,view.status)}</p>
    <div className="flex flex-wrap gap-2">
      <button type="button" className="xa-button secondary min-h-[44px]" disabled={view.status==='checking'} onClick={()=>void check()}>
        {rentalCopy(lang,!connected?'connect':view.status==='checking'?'verifyShort':eligible?'reverify':'verify')}
      </button>
      {view.status==='auth_required'&&connected&&<button type="button" className="xa-button secondary min-h-[44px]" onClick={requestOpenConnect}>{rentalCopy(lang,'reconnect')}</button>}
      {inGame&&<a href={classic} target="_blank" rel="noopener" className="xa-button secondary min-h-[44px]">{rentalCopy(lang,'fullPage')}</a>}
    </div>
    {eligible&&<div className="rounded-lg border border-emerald-500/30 p-3 text-sm" data-testid="rental-request-draft">
      <strong>{rentalCopy(lang,'requestDraft')}</strong>
      <p>{title} · {rentalCopy(lang,'notReserved')}</p>
      <p className="opacity-80">{rentalCopy(lang,'checksBefore')}</p>
    </div>}
  </section>
}
