/** Internal authenticated contribution registry; deliberately not mounted on HTTP.
 * Server owns verifier, reviewer authorization and database pool. Never signs or pays.
 */
import {randomUUID} from 'node:crypto'
import {findExistingAccountFromNeonToken} from './neonAuthIdentity.mjs'

const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i
const DIGEST=/^[a-f0-9]{64}$/
const JWT=/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/
export const contributionKinds=Object.freeze(['artwork','exhibition','education','translation','accessibility','curation'])
const deny=(status,error)=>({status,body:{ok:false,error}})
const success=(status,data)=>({status,body:{ok:true,...data,rewardAuthorized:false}})
const fields='id,kind,evidence_digest,rights_digest,created_at,review_state,reviewed_at'

export function createArtxContributionRegistry({enabled=false,pool,verifier,reviewerAllowed=async()=>false}={}){
 async function authenticate(authorization){
  if(enabled!==true||!pool||typeof verifier!=='function')return {error:deny(503,'registry_not_enabled')}
  if(typeof authorization!=='string'||authorization.length>8300||!authorization.startsWith('Bearer '))return {error:deny(401,'identity_required')}
  const token=authorization.slice(7)
  if(token.length<64||token.length>8192||!JWT.test(token))return {error:deny(401,'identity_required')}
  try{
   const account=await findExistingAccountFromNeonToken(pool,token,verifier)
   if(!account||!UUID.test(account))return {error:deny(403,'active_account_required')}
   return {account}
  }catch(e){return {error:deny(e?.message==='neon_auth_identity_unverified'?401:503,'identity_unavailable')}}
 }
 const unavailable=()=>deny(503,'registry_store_unavailable')
 const digest=v=>typeof v==='string'&&DIGEST.test(v)
 return Object.freeze({
  async submit({authorization,kind,evidenceDigest,rightsDigest}={}){
   const auth=await authenticate(authorization);if(auth.error)return auth.error
   if(!contributionKinds.includes(kind)||!digest(evidenceDigest)||!digest(rightsDigest))return deny(400,'invalid_contribution')
   try{
    const r=await pool.query(
     'INSERT INTO xa_artx_contributions(id,account_id,kind,evidence_digest,rights_digest) SELECT $1,id,$3,$4,$5 FROM xa_user_accounts WHERE id=$2 AND disabled_at IS NULL ON CONFLICT(evidence_digest) DO NOTHING RETURNING '+fields,
     [randomUUID(),auth.account,kind,evidenceDigest,rightsDigest])
    if(r.rows.length!==1)return deny(409,'contribution_not_recorded')
    return success(201,{contribution:r.rows[0]})
   }catch{return unavailable()}
  },
  async listMine({authorization}={}){
   const auth=await authenticate(authorization);if(auth.error)return auth.error
   try{
    const r=await pool.query('SELECT '+fields+' FROM xa_artx_contributions WHERE account_id=$1 AND EXISTS (SELECT 1 FROM xa_user_accounts WHERE id=$1 AND disabled_at IS NULL) ORDER BY created_at DESC,id LIMIT 100',[auth.account])
    return success(200,{contributions:r.rows,limit:100})
   }catch{return unavailable()}
  },
  async review({authorization,id,decision,reviewDigest}={}){
   const auth=await authenticate(authorization);if(auth.error)return auth.error
   if(typeof id!=='string'||!UUID.test(id)||!['verified','rejected'].includes(decision)||!digest(reviewDigest))return deny(400,'invalid_review')
   try{
    // Operator-controlled authorization; client-supplied roles are never read.
    if(await reviewerAllowed(auth.account)!==true)return deny(403,'reviewer_not_authorized')
    const r=await pool.query(
     "UPDATE xa_artx_contributions SET review_state=$3,reviewer_id=$2,review_digest=$4,reviewed_at=now() WHERE id=$1 AND account_id<>$2 AND review_state='pending' AND EXISTS (SELECT 1 FROM xa_user_accounts WHERE id=$2 AND disabled_at IS NULL) RETURNING "+fields,
     [id,auth.account,decision,reviewDigest])
    if(r.rows.length!==1)return deny(409,'review_not_recorded')
    return success(200,{contribution:r.rows[0]})
   }catch{return unavailable()}
  },
 })
}
