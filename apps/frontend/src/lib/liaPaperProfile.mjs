import {verifiedNeonAuthBase,verifiedXartistsApiBase} from './walletlessOtp.mjs'

const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i
const JWT=/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/
const states=['idle','running','paused','stopped']
const atomic=s=>typeof s==='string'&&/^-?(0|[1-9][0-9]{0,77})$/.test(s)
const unsigned=s=>atomic(s)&&!s.startsWith('-')
const validTime=s=>typeof s==='string'&&s.length<=40&&Number.isFinite(Date.parse(s))
export async function fetchLiaPaperProfile({accountId,authBase,apiBase,fetchImpl=fetch}){
 const neon=verifiedNeonAuthBase(authBase),access=verifiedXartistsApiBase(apiBase)
 if(!neon||!access||!UUID.test(accountId||''))throw Error('paper_profile_unavailable')
 const options={method:'GET',mode:'cors',cache:'no-store',redirect:'error',headers:{Accept:'application/json'}}
 try{
  const session=await fetchImpl(neon+'/get-session',{...options,credentials:'include',signal:AbortSignal.timeout(10000)})
  if(!session.ok)throw Error('session')
  const s=await session.json()
  const jwt=[session.headers?.get('set-auth-jwt'),s?.session?.token,s?.session?.access_token,s?.data?.session?.token].find(v=>typeof v==='string'&&v.length>=64&&v.length<=8192&&JWT.test(v))
  if(!jwt)throw Error('session')
  const privateGet=path=>fetchImpl(access+path,{...options,credentials:'omit',headers:{...options.headers,Authorization:'Bearer '+jwt},signal:AbortSignal.timeout(10000)})
  const me=await privateGet('/v1/account/me')
  if(!me.ok)throw Error('account')
  const identity=await me.json()
  if(identity?.ok!==true||identity.account?.id!==accountId)throw Error('account_changed')
  const response=await privateGet('/v1/lia/paper/me')
  if(response.status===404)return {status:'not_found'}
  if(response.status===503)return {status:'unavailable'}
  if(!response.ok)throw Error('paper')
  const raw=await response.json(),p=raw?.snapshot
  if(raw?.ok!==true||raw.liveTrading!==false||!validTime(raw.publishedAt)||p?.mode!=='paper_reference'||p.paper_only!==true||p.actionable!==false||!states.includes(p.status)||!['initialMexAtomic','freeMexAtomic','lockedMexAtomic','assumedCostMexAtomic'].every(k=>unsigned(p[k]))||!atomic(p.realizedMexAtomic)||!Array.isArray(p.journal)||p.journal.length>20)throw Error('paper')
  const pos=p.position
  if(pos!==null&&(!pos||!['EGLD','HTM'].includes(pos.asset)||!unsigned(pos.quantityAtomic)||!unsigned(pos.basisMexAtomic)))throw Error('position')
  const journal=p.journal.map(e=>{
   if(!e||!states.includes(e.status)||!validTime(e.at)||typeof e.reason!=='string'||!/^[a-z_]{1,64}$/.test(e.reason))throw Error('event')
   return {reason:e.reason,at:e.at,status:e.status}
  })
  return {status:'ready',publishedAt:raw.publishedAt,snapshot:{status:p.status,initialMexAtomic:p.initialMexAtomic,freeMexAtomic:p.freeMexAtomic,lockedMexAtomic:p.lockedMexAtomic,realizedMexAtomic:p.realizedMexAtomic,assumedCostMexAtomic:p.assumedCostMexAtomic,position:pos===null?null:{asset:pos.asset,quantityAtomic:pos.quantityAtomic,basisMexAtomic:pos.basisMexAtomic},journal}}
 }catch{throw Error('paper_profile_unavailable')}
}
export function displayMex(raw){
 if(!atomic(raw))throw Error('invalid_amount')
 const negative=raw.startsWith('-'),n=BigInt(raw),a=n<0n?-n:n,scale=10n**18n
 return (negative?'-':'')+(a/scale).toString()+'.'+(a%scale).toString().padStart(18,'0').slice(0,6)
}
