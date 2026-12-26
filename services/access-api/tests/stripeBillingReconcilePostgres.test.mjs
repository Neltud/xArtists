/** Disposable localhost-only PostgreSQL and synthetic signed Stripe events.
 * NO Stripe API, account signup, real customer or live finance interaction.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHmac,createHash} from 'node:crypto'
import {createXorusPrivateDelivery} from '../src/xorusPrivateDelivery.mjs'
import {previewCommercialOffer} from '../src/commercialRails.mjs'
import {createStripeBillingSandboxReconciler} from '../src/stripeBillingReconcile.mjs'

const db=process.env.TEST_XA_BILLING_DATABASE_URL||''
const permitted=(()=>{
  try{
    const u=new URL(db)
    return process.env.ALLOW_EPHEMERAL_XA_BILLING_PG_TEST==='1'&&
      u.protocol==='postgres:'&&['localhost','127.0.0.1'].includes(u.hostname)&&
      u.pathname==='/xartists_billing_probe'&&!u.search&&!u.hash
  }catch{return false}
})()
const clock=Date.parse('2026-11-13T14:45:00Z')
const secret='whsec_billingfixture000001'
const A='f1111111-1111-4111-8111-111111111111'
const B='f2222222-2222-4222-8222-222222222222'
const customer='cus_testcustomer01',sub='sub_testmonthly01',price='price_testmonthly01'
const intent='pi_testmonthly01'
const monthStart=Math.floor(clock/1000)-3600
const monthEnd=monthStart+30*86400
const invoice={object:'invoice',livemode:false,id:'in_testmonthly01',
  customer,subscription:sub,payment_intent:intent,currency:'eur',status:'paid',paid:true,
  amount_paid:379,billing_reason:'subscription_cycle',
  lines:{has_more:false,data:[{price:{id:price},period:{start:monthStart,end:monthEnd}}]},
}
const subObject={object:'subscription',id:sub,customer,livemode:false,status:'active'}
const signed=(id,type,obj,created=Math.floor(clock/1000))=>{
  const raw=Buffer.from(JSON.stringify({id,object:'event',livemode:false,created,
    type,data:{object:obj}}))
  const stamp=Math.floor(clock/1000)
  return {raw,signature:'t='+stamp+',v1='+
    createHmac('sha256',secret).update(String(stamp)+'.').update(raw).digest('hex'),
    webhookSecret:secret}
}
const pay=(id='evt_paidfirst001',created)=>signed(id,'invoice.paid',invoice,created)
// The test-only adapter below does not exist in production. It projects
// only the exact account/Price binding and a reconciled paid test receipt.
const authorizePulseFixture=(pool,subscription,expectedPrice)=>async({subject,subjectKind,offer,scope})=>{
  if(subjectKind!=='email'||offer!=='pulse'||scope!=='analysis:markets')return null
  const {rows:[row]}=await pool.query(`
    SELECT s.status,s.refunded,s.canceled_at,s.period_end,s.provider_verified_at,
           r.event_id
    FROM xa_fiat_subscriptions s
    JOIN xa_stripe_billing_bindings b ON b.subscription_id=s.provider_subscription_id
    JOIN xa_stripe_billing_receipts r ON r.subscription_id=b.subscription_id
    WHERE b.subscription_id=$1 AND s.user_id=$2 AND b.account_id=s.user_id
      AND s.provider='stripe' AND b.provider='stripe' AND b.stripe_mode='test'
      AND b.plan='fiat_379' AND b.amount_cents=379 AND b.currency='eur'
      AND b.interval_unit='month' AND b.price_id=$3 AND NOT b.terminal
      AND r.outcome='paid_test_ledger'
    ORDER BY r.event_created DESC LIMIT 1`,[subscription,subject,expectedPrice])
  if(!row||row.status!=='active'||row.refunded||row.canceled_at)return null
  return {grantId:'xag_offline_pulse_379',subject,subjectKind,offer,scope,status:'active',
    issuedAt:clock-1000,expiresAt:+row.period_end,ledgerCheckedAt:+row.provider_verified_at,
    quotaRemaining:1,quotaResetAt:+row.period_end,
    evidence:{kind:'verified_psp_subscription',verified:true,checkedAt:+row.provider_verified_at,
      eventId:row.event_id,settlement:'verified',billingStatus:'active'}}
}
const read=async(pool)=>({
  subscription:(await pool.query(
    'SELECT status,refunded,canceled_at,period_end FROM xa_fiat_subscriptions WHERE provider_subscription_id=$1',[sub]
  )).rows[0],
  events:Number((await pool.query('SELECT count(*)::int n FROM xa_subscription_events')).rows[0].n),
  receipts:Number((await pool.query('SELECT count(*)::int n FROM xa_stripe_billing_receipts')).rows[0].n),
})
const safety=x=>{
  assert.equal(x.mode,'test')
  assert.equal(x.grant_access,false)
  assert.equal(x.checkout_enabled,false)
  assert.equal(x.delivery_verified,false)
  assert.equal(x.execution_authorized,false)
}

test('Signed sandbox recurring invoices reconcile atomically; late events and cancel cannot reopen', {
  skip:!permitted&&'Requires disposable localhost PostgreSQL xartists_billing_probe with opt-in',
},async()=>{
  const pg=(await import('pg')).default
  const pool=new pg.Pool({connectionString:db,ssl:false,max:7})
  const exec=sql=>pool.query(readFileSync(new URL(sql,import.meta.url),'utf8'))
  try{
    await exec('../migrations/20261109_xa_accounts_v1.sql')
    await exec('../migrations/20261113_xa_stripe_billing_reconcile_sandbox.sql')
    await exec('../migrations/20261113_xa_stripe_billing_incident_hold_sandbox.sql')
    await exec('../migrations/20261113_xa_stripe_billing_incident_hold_sandbox.sql')
    await pool.query('INSERT INTO xa_user_accounts(id) VALUES($1),($2)',[A,B])
    await pool.query(`INSERT INTO xa_fiat_subscriptions
      (id,user_id,provider,provider_subscription_id,status,period_end,provider_verified_at)
      VALUES(gen_random_uuid(),$1,'stripe',$2,'incomplete',NOW()+INTERVAL '1 month',NOW())`,[A,sub])
    await pool.query(`INSERT INTO xa_stripe_billing_bindings
      (subscription_id,account_id,customer_id,price_id,plan,amount_cents)
      VALUES($1,$2,$3,$4,'fiat_379',379)`,[sub,A,customer,price])
    const disabled=createStripeBillingSandboxReconciler({pool,clock:()=>clock})
    safety(await disabled.reconcile(pay()))
    assert.equal((await read(pool)).events,0,'feature disabled must never write')

    const billing=createStripeBillingSandboxReconciler({pool,clock:()=>clock,enabled:true})
    const corrupted=pay()
    corrupted.signature='t='+Math.floor(clock/1000)+',v1='+('0'.repeat(64))
    const invalid=await billing.reconcile(corrupted);safety(invalid)
    assert.equal(invalid.ok,false)
    assert.equal((await read(pool)).events,0)

    const unauthenticated=await billing.reconcile(pay('evt_notbound001'))
    safety(unauthenticated)
    assert.equal(unauthenticated.ok,true,'same trusted binding but signed event is permitted')
    assert.equal(unauthenticated.outcome,'paid_test_ledger')
    assert.equal((await read(pool)).subscription.status,'active')
    assert.equal((await read(pool)).receipts,1)
    assert.equal((await read(pool)).events,1)

    const duplicate=await billing.reconcile(pay('evt_notbound001'))
    assert.equal(duplicate.ok,true);assert.equal(duplicate.duplicate,true)
    safety(duplicate)
    assert.equal((await read(pool)).receipts,1)

    const replayConflict=await billing.reconcile(signed(
      'evt_notbound001','invoice.paid',{...invoice,description:'different signed bytes'},
    ))
    safety(replayConflict)
    assert.equal(replayConflict.ok,false)
    assert.equal(replayConflict.reason,'conflicting_replayed_event')
    assert.equal((await read(pool)).receipts,1,'Changed bytes cannot overwrite a consumed event ID')

    const noPeriod=await billing.reconcile(signed(
      'evt_missingperiod1','invoice.paid',
      {...invoice,lines:{has_more:false,data:[{price:{id:price}}]}},
    ))
    safety(noPeriod)
    assert.equal(noPeriod.ok,false)
    assert.equal(noPeriod.reason,'invoice_service_period_unverified')
    assert.equal((await read(pool)).receipts,1)

    const mismatched=await billing.reconcile(signed(
      'evt_wrongprice001','invoice.paid',
      {...invoice,lines:{has_more:false,data:[{price:{id:'price_wrong001'},
        period:{start:monthStart,end:monthEnd}}]}},
    ))
    safety(mismatched);assert.equal(mismatched.ok,false)
    assert.equal((await read(pool)).receipts,1)

    const failed=await billing.reconcile(signed(
      'evt_failedinvoice001','invoice.payment_failed',
      {...invoice,paid:false,status:'open',amount_paid:0},
      Math.floor(clock/1000)+1,
    ))
    safety(failed);assert.equal(failed.outcome,'payment_failed')
    assert.equal((await read(pool)).subscription.status,'past_due')

    const late=await billing.reconcile(pay('evt_paidlate001',Math.floor(clock/1000)-1))
    safety(late);assert.equal(late.outcome,'late_ignored')
    assert.equal((await read(pool)).subscription.status,'past_due')

    const staleCancel=await billing.reconcile(signed(
      'evt_canceled0001','customer.subscription.deleted',
      {...subObject,status:'canceled'},Math.floor(clock/1000)-10,
    ))
    safety(staleCancel);assert.equal(staleCancel.outcome,'canceled')
    const canceled=(await read(pool)).subscription
    assert.equal(canceled.status,'canceled')
    assert.ok(canceled.canceled_at instanceof Date)

    const terminal=await billing.reconcile(pay('evt_paidaftercancel01',
      Math.floor(clock/1000)+2))
    safety(terminal);assert.equal(terminal.outcome,'terminal_ignored')
    assert.equal((await read(pool)).subscription.status,'canceled')
    const expected=(await read(pool))
    assert.equal(expected.events,5)
    assert.equal(expected.receipts,5)
  }finally{await pool.end()}
})

test('signed partial refund and dispute permanently revoke test-ledger status with immutable receipts', {
  skip:!permitted&&'Requires disposable localhost PostgreSQL xartists_billing_probe with opt-in',
},async()=>{
  const pg=(await import('pg')).default
  const pool=new pg.Pool({connectionString:db,ssl:false,max:4})
  const billing=createStripeBillingSandboxReconciler({pool,clock:()=>clock,enabled:true})
  const refundSub='sub_refundtest01',disputeSub='sub_disputetest01'
  const refundPI='pi_refundtest01',disputePI='pi_disputetest01'
  const setup=async(subscription_id,plan,amount_cents,price_id)=>{
    await pool.query(`INSERT INTO xa_fiat_subscriptions (id,user_id,provider,provider_subscription_id,status,period_end,provider_verified_at) VALUES(gen_random_uuid(),$1,'stripe',$2,'incomplete',NOW()+INTERVAL '1 month',NOW())`,[B,subscription_id])
    await pool.query('INSERT INTO xa_stripe_billing_bindings (subscription_id,account_id,customer_id,price_id,plan,amount_cents) VALUES ($1,$2,$3,$4,$5,$6)',[subscription_id,B,customer,price_id,plan,amount_cents])
  }
  const paidInvoice=(subscription_id,pi,amount_cents,price_id,id)=>({...invoice,
    id,subscription:subscription_id,payment_intent:pi,amount_paid:amount_cents,
    lines:{has_more:false,data:[{price:{id:price_id},period:{start:monthStart,end:monthEnd}}]},
  })
  const status=async id=>(await pool.query(
    'SELECT status,refunded,canceled_at FROM xa_fiat_subscriptions WHERE provider_subscription_id=$1',[id]
  )).rows[0]
  const terminal=async id=>(await pool.query(
    'SELECT terminal FROM xa_stripe_billing_bindings WHERE subscription_id=$1',[id]
  )).rows[0].terminal
  const paymentCounts=async()=>({
    linked:Number((await pool.query('SELECT count(*)::int n FROM xa_stripe_billing_payments WHERE subscription_id IN ($1,$2)',[refundSub,disputeSub])).rows[0].n),
    incidents:Number((await pool.query('SELECT count(*)::int n FROM xa_stripe_billing_incident_receipts WHERE subscription_id IN ($1,$2)',[refundSub,disputeSub])).rows[0].n),
  })
  try{
    await setup(refundSub,'fiat_579',579,'price_refundtest01')
    await setup(disputeSub,'fiat_979',979,'price_disputetest01')
    const refundCharge={object:'charge',livemode:false,customer,currency:'eur',
      payment_intent:refundPI,amount:579,amount_refunded:10,refunded:false}
    let event=signed('evt_refundbeforepaid01','charge.refunded',refundCharge)
    let result=await billing.reconcile(event)
    safety(result)
    assert.equal(result.ok,false)
    assert.equal(result.reason,'incident_payment_not_linked','no prior paid invoice cannot authorize a refund')
    assert.equal((await paymentCounts()).incidents,0)

    result=await billing.reconcile(signed('evt_paidrefund01','invoice.paid',
      paidInvoice(refundSub,refundPI,579,'price_refundtest01','in_refundtest01')))
    safety(result)
    assert.equal(result.outcome,'paid_test_ledger')
    assert.equal((await status(refundSub)).status,'active')

    const evil={...refundCharge,payment_intent:'pi_otheraccount01'}
    result=await billing.reconcile(signed('evt_wrongaccount01','charge.refunded',evil))
    safety(result);assert.equal(result.ok,false)
    const wrongCustomer={...refundCharge,customer:'cus_otheraccount01'}
    result=await billing.reconcile(signed('evt_wrongcustomer01','charge.refunded',wrongCustomer))
    safety(result);assert.equal(result.ok,false)
    assert.equal(result.reason,'incident_binding_mismatch')
    result=await billing.reconcile(signed('evt_wrongamount01','charge.refunded',
      {...refundCharge,amount:999}))
    safety(result);assert.equal(result.ok,false)
    assert.equal((await status(refundSub)).status,'active')

    event=signed('evt_partialrefund01','charge.refunded',refundCharge,
      Math.floor(clock/1000)-2)
    result=await billing.reconcile(event)
    safety(result)
    assert.equal(result.outcome,'refund_revoked')
    assert.equal((await status(refundSub)).status,'canceled')
    assert.equal((await status(refundSub)).refunded,true)
    assert.equal(await terminal(refundSub),true)
    result=await billing.reconcile(event)
    safety(result)
    assert.equal(result.duplicate,true)
    assert.equal(result.outcome,'refund_revoked')
    result=await billing.reconcile(signed('evt_refundconflict01','invoice.paid',
      paidInvoice(refundSub,'pi_refundlater01',579,'price_refundtest01','in_refundlater01'),
      Math.floor(clock/1000)+4))
    safety(result);assert.equal(result.outcome,'terminal_ignored')
    assert.equal((await status(refundSub)).status,'canceled')
    assert.equal((await paymentCounts()).incidents,1)

    result=await billing.reconcile(signed('evt_paiddispute01','invoice.paid',
      paidInvoice(disputeSub,disputePI,979,'price_disputetest01','in_disputetest01')))
    safety(result);assert.equal(result.outcome,'paid_test_ledger')
    const dispute={object:'dispute',livemode:false,currency:'eur',
      payment_intent:disputePI,amount:400,status:'needs_response'}
    result=await billing.reconcile(signed('evt_disputecreated01','charge.dispute.created',
      dispute,Math.floor(clock/1000)-5))
    safety(result)
    assert.equal(result.outcome,'dispute_held')
    assert.equal((await status(disputeSub)).status,'unpaid')
    assert.equal((await status(disputeSub)).refunded,false)
    assert.equal(await terminal(disputeSub),true)
    result=await billing.reconcile(signed('evt_disputeupdate01','customer.subscription.updated',
      {object:'subscription',id:disputeSub,customer,livemode:false,status:'active'},
      Math.floor(clock/1000)+7))
    safety(result)
    assert.equal(result.outcome,'terminal_ignored')
    assert.equal((await status(disputeSub)).status,'unpaid')
    assert.deepEqual(await paymentCounts(),{linked:2,incidents:2})
    assert.equal((await pool.query("SELECT to_regclass('public.xa_xorus_grants') AS grants")).rows[0].grants,null)
  }finally{await pool.end()}
})

test('sandbox reconciler refuses a non-disposable database before any ledger write',async()=>{
  const issued=[]
  const client={
    query:async sql=>{
      issued.push(sql)
      if(sql==='SELECT current_database() AS database_name')
        return {rows:[{database_name:'xartists_access'}]}
      return {rows:[]}
    },
    release:()=>{},
  }
  const guard=createStripeBillingSandboxReconciler({
    enabled:true,clock:()=>clock,pool:{connect:async()=>client,
      options:{connectionString:'postgres://postgres:postgres@127.0.0.1:5432/xartists_billing_probe'}},
  })
  const outcome=await guard.reconcile(pay('evt_remoteprotected01'))
  safety(outcome)
  assert.equal(outcome.ok,false)
  assert.equal(outcome.reason,'disposable_database_required')
  assert.deepEqual(issued,['BEGIN','SELECT current_database() AS database_name','ROLLBACK'])
})


test('sandbox reconciler refuses even a remote database named like its test database',async()=>{
  let connected=0
  const guard=createStripeBillingSandboxReconciler({
    enabled:true,clock:()=>clock,pool:{
      options:{connectionString:'postgres://postgres:fixture@remote.example/xartists_billing_probe'},
      connect:async()=>{connected++;throw Error('MUST NOT CONNECT')},
    },
  })
  const result=await guard.reconcile(pay('evt_remoteclone0001'))
  safety(result)
  assert.equal(result.reason,'disposable_database_required')
  assert.equal(connected,0)
})

test('Real PostgreSQL FK and price checks prevent arbitrary subscription or unsafe pricing', {
  skip:!permitted&&'Requires disposable localhost PostgreSQL xartists_billing_probe with opt-in',
},async()=>{
  const pg=(await import('pg')).default
  const pool=new pg.Pool({connectionString:db,ssl:false,max:3})
  try{
    const invalid=()=>pool.query(`INSERT INTO xa_stripe_billing_bindings
      (subscription_id,account_id,customer_id,price_id,plan,amount_cents)
      VALUES($1,$2,$3,$4,'fiat_979',379)`,[
        'sub_invalidprice01',B,'cus_testcustomer99','price_wrongtest99',
      ])
    await assert.rejects(invalid(),err=>err.code==='23514')
    const missing=()=>pool.query(`INSERT INTO xa_stripe_billing_bindings
      (subscription_id,account_id,customer_id,price_id,plan,amount_cents)
      VALUES($1,$2,$3,$4,'fiat_379',379)`,[
        'sub_unknown5555',A,'cus_testcustomer01','price_testmonthly01',
      ])
    await assert.rejects(missing(),err=>err.code==='23503')
  }finally{await pool.end()}
})

test('Pulse 3.79 EUR/month: verified test invoice permits only Pulse, refund removes access', {
  skip:!permitted&&'Requires disposable localhost PostgreSQL xartists_billing_probe with opt-in',
},async()=>{
  const pg=(await import('pg')).default
  const pool=new pg.Pool({connectionString:db,ssl:false,max:4})
  const exec=sql=>pool.query(readFileSync(new URL(sql,import.meta.url),'utf8'))
  try{
    await exec('../migrations/20261109_xa_accounts_v1.sql')
    await exec('../migrations/20261113_xa_stripe_billing_reconcile_sandbox.sql')
    await exec('../migrations/20261113_xa_stripe_billing_incident_hold_sandbox.sql')
    await pool.query('INSERT INTO xa_user_accounts(id) VALUES($1),($2) ON CONFLICT DO NOTHING',[A,B])
    const subscription='sub_pulsepilot379', priceId='price_pulsepilot379'
    const paymentIntent='pi_pulsepilot379'
    await pool.query(`INSERT INTO xa_fiat_subscriptions
      (id,user_id,provider,provider_subscription_id,status,period_end,provider_verified_at)
      VALUES(gen_random_uuid(),$1,'stripe',$2,'incomplete',$3,$4)`,[A,subscription,new Date(monthEnd*1000),new Date(clock)])
    await pool.query(`INSERT INTO xa_stripe_billing_bindings
      (subscription_id,account_id,customer_id,price_id,plan,amount_cents)
      VALUES($1,$2,$3,$4,'fiat_379',379)`,[subscription,A,customer,priceId])
    const billing=createStripeBillingSandboxReconciler({pool,clock:()=>clock,enabled:true})
    const payload={schema:'xorus_private_analysis/v1',offer:'pulse',scope:'analysis:markets',
      title:'Pulse (fixture)',summary:'Rapport fictif, non commercial.',stance:'ABSTAIN',
      source_ts:new Date(clock-2000).toISOString(),generated_at:new Date(clock-1000).toISOString(),
      findings:[],risks:[],scenarios:[],limitations:[],raw_data_included:false,executable:false}
    const reportId=createHash('sha256').update(JSON.stringify(Object.fromEntries(
      Object.keys(payload).sort().map(key=>[key,payload[key]])))).digest('hex')
    const metadata={reportId,offer:'pulse',scope:'analysis:markets',kind:'derived_xartists_analysis',
      visibility:'private',status:'ready',rawDataIncluded:false,commercialUsageApproved:true,
      sourceTs:clock-2000,generatedAt:clock-1000,expiresAt:clock+60000}
    const actorToken=(id)=>id.repeat(80)+'.'+'b'.repeat(80)+'.'+'c'.repeat(80)
    let reads=0
    const delivery=createXorusPrivateDelivery({enabled:true,commercialUsageRightsVerified:true,clock:()=>clock,
      verifyAccount:async token=>{
        const subject=token===actorToken('a')?A:token===actorToken('b')?B:null
        return subject?{kind:'email',verified:true,proof:'verified_email_session',subject}:null
      },
      repo:{lookupGrant:authorizePulseFixture(pool,subscription,priceId),
        lookupReport:async({offer})=>offer==='pulse'?metadata:null,
        lookupContent:async()=>payload,
        reserveQuota:async({grantId})=>{reads++;return {grantId,reserved:true,remaining:0}}}})
    const readPilot=(id='a',offer='pulse')=>delivery.read({reportId,offer,authorization:'Bearer '+actorToken(id)})
    const pilotInvoice={...invoice,id:'in_pulsepilot379',subscription,payment_intent:paymentIntent,amount_paid:379,
      lines:{has_more:false,data:[{price:{id:priceId},period:{start:monthStart,end:monthEnd}}]}}
    assert.equal((await readPilot()).status,403)
    for(const provider of ['paybox','moonpay']){
      const candidate=previewCommercialOffer({sku:'fiat_379',provider})
      assert.equal(candidate.can_pay,false)
      assert.equal(candidate.can_grant_entitlement,false)
    }
    const underpaid=await billing.reconcile(signed('evt_pulseunderpaid379','invoice.paid',{...pilotInvoice,amount_paid:378}))
    assert.equal(underpaid.ok,false)
    assert.equal((await readPilot()).status,403)
    const paid=signed('evt_pulsepilotpaid379','invoice.paid',pilotInvoice)
    const settled=await billing.reconcile(paid)
    assert.equal(settled.outcome,'paid_test_ledger');safety(settled)
    assert.equal((await billing.reconcile(paid)).duplicate,true)
    assert.equal((await readPilot('x')).status,401)
    assert.equal((await readPilot('b')).status,403)
    assert.equal((await readPilot('a','yield')).status,404)
    assert.equal((await readPilot('a','sentinel')).status,404)
    const delivered=await readPilot()
    assert.equal(delivered.status,200)
    assert.deepEqual(delivered.body.report,payload)
    const refund=await billing.reconcile(signed('evt_pulserefund379','charge.refunded',{
      object:'charge',livemode:false,customer,currency:'eur',payment_intent:paymentIntent,
      amount:379,amount_refunded:379,refunded:true,
    }))
    assert.equal(refund.ok,true);safety(refund)
    assert.equal((await readPilot()).status,403)
    assert.equal(reads,1)
  }finally{await pool.end()}
})
