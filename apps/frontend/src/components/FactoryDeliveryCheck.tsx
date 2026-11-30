import {useEffect,useRef,useState} from 'react'
import {useI18n} from '../i18n/I18nContext'
import {verifyFactoryDelivery} from '../lib/factoryDeliveryReceipt'
import type {FactoryMintPlan} from '../lib/factoryMintPlan'
import type {FactoryJournalSnapshot} from '../lib/factoryJournalStore'

export default function FactoryDeliveryCheck({plan,snapshot}:{plan:FactoryMintPlan;snapshot:FactoryJournalSnapshot}){
 const {lang}=useI18n(),fr=lang==='fr'
 const t=(a:string,b:string)=>fr?a:b
 const rows=snapshot.journal.entries.filter(row=>row.attempts[row.attempts.length-1]?.status==='transaction_confirmed')
 const [edition,setEdition]=useState('')
 const selected=rows.find(row=>String(row.edition)===edition)||rows[rows.length-1]
 const attempt=selected?.attempts[selected.attempts.length-1]
 const key=JSON.stringify([plan.root,plan.wallet,plan.collection,selected?.edition,attempt?.hash,attempt?.at])
 const current=useRef(key);current.current=key
 const active=useRef<AbortController|null>(null)
 const [state,setState]=useState<{key:string;result:Awaited<ReturnType<typeof verifyFactoryDelivery>>|null}|null>(null)
 useEffect(()=>()=>{active.current?.abort();active.current=null},[key])
 if(!selected||!attempt?.hash)return null
 const check=async()=>{
  if(active.current)return
  const controller=new AbortController();active.current=controller;setState({key,result:null})
  try{
   const result=await verifyFactoryDelivery({hash:attempt.hash!,wallet:plan.wallet,collection:plan.collection,expected:{data:selected.data,at:attempt.at},signal:controller.signal})
   if(!controller.signal.aborted&&current.current===key)setState({key,result})
  }finally{if(active.current===controller)active.current=null}
 }
 const view=state?.key===key?state:null
 const result=view?.result
 return <section className="space-y-2 rounded-xl border border-[color:var(--xa-border)] p-3" data-testid="factory-delivery-check">
  <h3 className="font-semibold">{t('Vérifier le NFT reçu','Verify received NFT')}</h3>
  <label className="block text-sm">{t('Édition confirmée dans le journal','Journal-confirmed edition')}
   <select className="block w-full min-w-0 rounded-lg border p-2" value={String(selected.edition)} onChange={event=>{active.current?.abort();active.current=null;setState(null);setEdition(event.target.value)}}>
    {rows.map(row=><option key={row.edition} value={row.edition}>{row.edition}</option>)}
   </select>
  </label>
  <button type="button" className="btn-secondary min-h-[44px]" disabled={!!view&&!result} onClick={()=>void check()}>{t('Vérifier sur MultiversX','Verify on MultiversX')}</button>
  {view&&!result&&<p role="status">{t('Vérification en cours…','Checking…')}</p>}
  {result&&<div role="status" className="text-sm break-words">
   <p>{result.status==='owned'?t('Création et présence actuelle dans le wallet vérifiées.','Creation and current wallet possession verified.'):result.status==='created'?t('Création vérifiée ; présence actuelle dans le wallet non confirmée.','Creation verified; current wallet possession unconfirmed.'):t('Création NFT non confirmée par ce contrôle.','NFT creation not confirmed by this check.')}</p>
   {result.identifier&&<a href={'https://explorer.multiversx.com/nfts/'+result.identifier} target="_blank" rel="noopener noreferrer">{result.identifier}</a>}
   {result.checkedAt&&<p>{result.checkedAt}</p>}
  </div>}
 </section>
}
