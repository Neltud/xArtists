/** Internal production journal. Not an HTTP handler or wallet signer.
 * actor MUST be established by a trusted server-side wallet authentication flow.
 * plan MUST be rebuilt from the verified manifest before any future signing.
 * These methods are intentionally not exposed by the Neon Studio handler.
 */
import {createHash,randomUUID} from 'node:crypto'
import {erdToPubkey} from '../../../services/access-api/src/siwx.mjs'
const HASH=/^[a-f0-9]{64}$/
const ROOT=/^bafyrei[a-z2-7]{52}$/
const COLLECTION=/^[A-Z0-9]{3,10}-[a-f0-9]{6}$/
const ID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/
const fail=(code,statusCode=400)=>Object.assign(new Error(code),{statusCode})
const requireThat=(value,code,status)=>{if(!value)throw fail(code,status)}
const hex=s=>Buffer.from(s,'utf8').toString('hex')
const unhex=s=>{
 requireThat(typeof s==='string'&&/^(?:[0-9a-f]{2})+$/.test(s),'factory_invalid_payload')
 const text=Buffer.from(s,'hex').toString('utf8')
 requireThat(hex(text)===s,'factory_invalid_payload')
 return text
}
const IPFS=/^ipfs:\/\/bafy[a-z2-7]{55}$/
function validatePlan(actor,plan){
 erdToPubkey(actor)
 requireThat(plan?.schema==='xartists-factory-mint-plan/v1'&&plan.wallet===actor&&
   COLLECTION.test(plan.collection)&&ROOT.test(plan.root)&&
   plan.publicationVerified===false&&plan.signingEnabled===false&&
   Array.isArray(plan.drafts)&&plan.drafts.length>=1&&plan.drafts.length<=10000,'factory_invalid_plan')
 const royalties=Math.round(plan.royaltiesPct*100)
 requireThat(typeof plan.royaltiesPct==='number'&&Number.isFinite(plan.royaltiesPct)&&
   royalties>=0&&royalties<=1000&&Math.abs(plan.royaltiesPct*100-royalties)<1e-8,'factory_invalid_royalties')
 const rows=plan.drafts.map((draft,i)=>{
  const t=draft?.transaction
  requireThat(draft?.edition===i+1&&t?.receiver===actor&&t.chainID==='1'&&t.value==='0'&&
   typeof t.data==='string'&&t.data.length<=8192&&t.gasLimit===20000000,'factory_invalid_payload')
  const p=t.data.split('@')
  requireThat(p.length===9&&p[0]==='ESDTNFTCreate'&&p[1]===hex(plan.collection)&&p[2]==='01'&&
   /^[a-f0-9]{2,4}$/.test(p[4])&&parseInt(p[4],16)===royalties&&p[5]==='','factory_invalid_payload')
  const name=unhex(p[3]),image=unhex(p[7]),metadata=unhex(p[8])
  requireThat(name.length>=1&&name.length<=50&&name.trim()===name&&!/[\u0000-\u001f\u007f]/u.test(name)&&
   IPFS.test(image)&&IPFS.test(metadata)&&image===draft.imageUri&&metadata===draft.metadataUri&&
   unhex(p[6])==='metadata:'+metadata.slice(7)+';tags:xartists,studio;factory:'+plan.root+':'+draft.edition,'factory_invalid_payload')
  return t.data
 })
 const digest=createHash('sha256').update(JSON.stringify([actor,plan.collection,plan.root,royalties,rows])).digest('hex')
 return {rows,royalties,digest}
}
const requireRevision=revision=>requireThat(Number.isSafeInteger(revision)&&revision>=0,'factory_revision_required')
const summary=row=>({id:row.id,wallet:row.wallet,collection:row.collection,archiveRoot:row.archive_root,
 quantity:row.quantity,royaltiesBps:row.royalties_bps,revision:row.revision,nextEdition:row.next_edition,
 transactionConfirmed:row.next_edition-1,signingEnabled:false})
async function transaction(pool,work){
 const c=await pool.connect()
 try{await c.query('BEGIN');const value=await work(c);await c.query('COMMIT');return value}
 catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}finally{c.release()}
}
async function lot(c,actor,id,revision,lock=true){
 erdToPubkey(actor);requireThat(ID.test(id),'factory_invalid_lot')
 const q=await c.query('SELECT * FROM public.xartists_factory_lots WHERE id=$1 AND wallet=$2'+(lock?' FOR UPDATE':''),[id,actor])
 const row=q.rows[0];requireThat(row,'factory_lot_not_found',404)
 if(revision!==undefined)requireThat(Number.isSafeInteger(revision)&&revision>=0&&row.revision===revision,'factory_revision_conflict',409)
 return row
}
async function pending(c,row){
 const q=await c.query("SELECT a.*,e.tx_data FROM public.xartists_factory_attempts a JOIN public.xartists_factory_editions e USING(lot_id,edition) WHERE a.lot_id=$1 AND a.status='pending'",[row.id])
 return q.rows[0]||null
}
async function advance(c,row,confirmed=false){
 const q=await c.query('UPDATE public.xartists_factory_lots SET revision=revision+1,next_edition=next_edition+$2,updated_at=now() WHERE id=$1 RETURNING *',[row.id,confirmed?1:0])
 return summary(q.rows[0])
}
async function readMainnet(attempt,actor,request){
 try{
  const res=await request('https://api.multiversx.com/transactions/'+attempt.tx_hash,{method:'GET',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)})
  if(!res.ok)return 'pending'
  const j=await res.json(),started=new Date(attempt.started_at).getTime()
  if(j.txHash!==attempt.tx_hash||j.sender!==actor||j.receiver!==actor||String(j.value)!=='0'||
    typeof j.data!=='string'||Buffer.from(j.data,'base64').toString('utf8')!==attempt.tx_data||
    !Number.isSafeInteger(j.timestamp)||j.timestamp*1000<started-5000||j.timestamp*1000>Date.now()+30000)return 'pending'
  if(j.status==='success')return 'transaction_confirmed'
  if(['fail','failed','invalid'].includes(j.status))return 'transaction_failed'
 }catch{/* ambiguous results stay locked */}
 return 'pending'
}
export function createFactoryJournalStore(pool,{request=fetch}={}){
 return {
  async prepare(actor,plan){
   const {rows,royalties,digest}=validatePlan(actor,plan)
   return transaction(pool,async c=>{
    // Serialize creation and quota per actor, including duplicate requests.
    await c.query("SELECT pg_advisory_xact_lock(hashtext('xartists-factory-wallet-v1'),hashtext($1))",[actor])
    const q=await c.query('SELECT * FROM public.xartists_factory_lots WHERE wallet=$1 AND collection=$2 AND archive_root=$3',[actor,plan.collection,plan.root])
    if(q.rows[0]){
     requireThat(q.rows[0].plan_sha256===digest,'factory_plan_conflict',409)
     return summary(q.rows[0])
    }
    const count=await c.query('SELECT count(*)::int AS n FROM public.xartists_factory_lots WHERE wallet=$1',[actor])
    requireThat(count.rows[0].n<10,'factory_lot_quota',429)
    const id=randomUUID()
    const result=await c.query('INSERT INTO public.xartists_factory_lots(id,wallet,collection,archive_root,plan_sha256,quantity,royalties_bps) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *',[id,actor,plan.collection,plan.root,digest,rows.length,royalties])
    await c.query('INSERT INTO public.xartists_factory_editions(lot_id,edition,tx_data) SELECT $1,ord::int,value FROM unnest($2::text[]) WITH ORDINALITY AS r(value,ord)',[id,rows])
    return summary(result.rows[0])
   })
  },
  async get(actor,id){
   return transaction(pool,async c=>{
    const row=await lot(c,actor,id,undefined),a=await pending(c,row)
    return {...summary(row),pending:a?{edition:a.edition,attempt:a.attempt,hash:a.tx_hash,startedAt:a.started_at}:null}
   })
  },
  async reserve(actor,id,revision){
   requireRevision(revision)
   return transaction(pool,async c=>{
    const row=await lot(c,actor,id,revision)
    requireThat(row.next_edition<=row.quantity,'factory_lot_complete',409)
    requireThat(!await pending(c,row),'factory_reconciliation_required',409)
    const q=await c.query('SELECT coalesce(max(attempt),0)::int AS n FROM public.xartists_factory_attempts WHERE lot_id=$1 AND edition=$2',[id,row.next_edition])
    const attempt=q.rows[0].n+1;requireThat(attempt<=100,'factory_attempt_quota',429)
    await c.query('INSERT INTO public.xartists_factory_attempts(lot_id,edition,attempt) VALUES($1,$2,$3)',[id,row.next_edition,attempt])
    return advance(c,row)
   })
  },
  async attach(actor,id,revision,hash){
   requireRevision(revision)
   requireThat(typeof hash==='string'&&HASH.test(hash),'factory_invalid_hash')
   return transaction(pool,async c=>{
    const row=await lot(c,actor,id,revision),a=await pending(c,row)
    requireThat(a&&(a.tx_hash===null||a.tx_hash===hash),'factory_reconciliation_required',409)
    if(a.tx_hash===hash)return summary(row)
    try{
     await c.query('UPDATE public.xartists_factory_attempts SET tx_hash=$4 WHERE lot_id=$1 AND edition=$2 AND attempt=$3',[id,a.edition,a.attempt,hash])
    }catch(e){if(e.code==='23505')throw fail('factory_hash_already_used',409);throw e}
    return advance(c,row)
   })
  },
  async reconcile(actor,id,revision){
   requireRevision(revision)
   const snapshot=await transaction(pool,async c=>{
    const row=await lot(c,actor,id,revision),a=await pending(c,row)
    requireThat(a?.tx_hash,'factory_hash_required',409)
    return a
   })
   const status=await readMainnet(snapshot,actor,request)
   return transaction(pool,async c=>{
    const row=await lot(c,actor,id,revision),a=await pending(c,row)
    requireThat(a&&a.tx_hash===snapshot.tx_hash&&a.attempt===snapshot.attempt&&a.edition===snapshot.edition,'factory_revision_conflict',409)
    if(status==='pending')return summary(row)
    await c.query('UPDATE public.xartists_factory_attempts SET status=$4 WHERE lot_id=$1 AND edition=$2 AND attempt=$3',[id,a.edition,a.attempt,status])
    return advance(c,row,status==='transaction_confirmed')
   })
  }
 }
}
