/** Indicative published EGLD observation; never a trade input or real-time quote. */
import {useEffect,useState} from 'react'
export type OracleState={price:number;ok:boolean;source:string;ts:number;loading:boolean;error:string|null}
const empty=(loading=false):OracleState=>({price:0,ok:false,source:'',ts:0,loading,error:loading?null:'unavailable'})
const BASE=import.meta.env.BASE_URL||'/'
const readerUrl:string=BASE+'game/city-street-information.mjs'
type Reader={STREET_PRICE_MAX_AGE:number;parseStreetEgld:(raw:unknown,now:number)=>{price:number;at:number}|null}
export function useOraclePrice(pollMs=60000):OracleState{
 const [state,setState]=useState<OracleState>(()=>empty(true))
 useEffect(()=>{
  let stopped=false,active:AbortController|null=null,expiry:number|undefined
  const refresh=async()=>{
   if(stopped||active)return
   const c=new AbortController();active=c
   const timeout=window.setTimeout(()=>c.abort(),6000)
   try{
    const reader=await import(/* @vite-ignore */ readerUrl) as Reader
    const r=await fetch(BASE+'data/live_news.json',{cache:'no-store',credentials:'omit',redirect:'error',signal:c.signal})
    if(!r.ok)throw Error('unavailable')
    const row=reader.parseStreetEgld(await r.json(),Date.now())
    if(stopped)return
    if(c.signal.aborted)throw Error('unavailable')
    if(!row||Date.now()-row.at>=reader.STREET_PRICE_MAX_AGE)throw Error('expired')
    window.clearTimeout(expiry)
    setState({price:row.price,ok:true,source:'MultiversX economics · published indicative observation',ts:row.at/1000,loading:false,error:null})
    expiry=window.setTimeout(()=>{if(!stopped)setState(empty())},Math.max(0,row.at+reader.STREET_PRICE_MAX_AGE-Date.now()))
   }catch{if(!stopped){window.clearTimeout(expiry);setState(empty())}}
   finally{window.clearTimeout(timeout);active=null}
  }
  void refresh();const timer=window.setInterval(()=>void refresh(),Math.max(10000,pollMs))
  return()=>{stopped=true;active?.abort();window.clearInterval(timer);window.clearTimeout(expiry)}
 },[pollMs])
 return state
}
