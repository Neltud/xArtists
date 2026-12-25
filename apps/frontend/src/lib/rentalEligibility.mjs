// The only request is the access API read-only eligibility endpoint.
// Never infer entitlement from browser NFT lists, wallet addresses or draft storage.
const PLACEMENTS = new Set(['gallery_wall','advertising'])
const FIRST_PARTY = new Set(['https://api.xartists.art','https://xartists-access-api.onrender.com'])
const locked = row => row?.rental_active===false && row.reservation_created===false &&
  row.payment_enabled===false && row.executable===false && row.signing_required===false
const status = value => ({status:value})
export function rentalEligibilityBase(value, allowDev=false) {
  try {
    const u=new URL(value)
    if(u.username||u.password||u.search||u.hash||u.pathname!=='/')return null
    if(FIRST_PARTY.has(u.origin))return u.origin
    if(allowDev&&u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname)&&u.port)return u.origin
  }catch{}
  return null
}
export function rentalEligibilityResponse(code,row,placement,now=Date.now()) {
  if(code===503&&row?.error==='rental_eligibility_disabled')return status('closed')
  if(code===401&&row?.error==='verified_wallet_required')return status('auth_required')
  if(code===403&&row?.error==='black_art_pass_required'&&locked(row)&&row.eligible===false)return status('not_holder')
  const checkedAt=typeof row?.ownership_checked_at==='string'?Date.parse(row.ownership_checked_at):NaN
  if(code===200&&PLACEMENTS.has(placement)&&row?.ok===true&&row.eligible===true&&
     row.placement===placement&&row.plan==='request_only'&&row.entitlement==='black_art_pass_holder'&&
     row.recheck_required===true&&row.draft?.placement===placement&&row.draft?.status==='not_reserved'&&
     locked(row)&&Number.isFinite(checkedAt)&&checkedAt<=now+5000&&now-checkedAt<=60000)
    return {status:'eligible',checkedAt,draft:{placement,status:'not_reserved'}}
  return status('unavailable')
}
export async function requestRentalEligibility({base,allowDev=false,placement,token,request=globalThis.fetch,signal}={}) {
  const api=rentalEligibilityBase(base,allowDev)
  if(!api||!PLACEMENTS.has(placement)||typeof request!=='function')return status('unavailable')
  if(typeof token!=='string'||!token||token.length>4096)return status('auth_required')
  const controller=new AbortController(),abort=()=>controller.abort()
  const timer=setTimeout(abort,9000)
  try {
    if(signal?.aborted)return status('unavailable')
    signal?.addEventListener('abort',abort,{once:true})
    const response=await request(api+'/v1/rental/eligibility',{
      method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
      body:JSON.stringify({placement}),credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal,
    })
    if(controller.signal.aborted)return status('unavailable')
    const row=await response.json().catch(()=>null)
    if(controller.signal.aborted)return status('unavailable')
    return rentalEligibilityResponse(response?.status,row,placement)
  }catch{return status('unavailable')}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
}
