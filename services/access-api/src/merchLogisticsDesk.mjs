import { calculateMerchMargin } from './merchFulfillmentCandidate.mjs';
const DAY=86_400_000;
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9._:-]{1,128}$/.test(x);
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const time=x=>Number.isSafeInteger(x)&&x>0;
const stages=['accepted','production','shipped','delivered'];
const contactStages=['prospect','outreach_sent','reply_received','quote_received','sample_approved'];

/** Returns next suggested task, never sends email. A shared private contact register
 * must supply canonical partner ids and existing Dot/operator outreach records.
 */
export function planSupplierFollowup({partnerId,contact,now,waitDays=7}={}){
 if(!id(partnerId)||!time(now)||!Number.isInteger(waitDays)||waitDays<1||waitDays>30)throw new TypeError('invalid_contact_policy');
 const result=nextAction=>({partnerId,nextAction,sendAllowed:false,dispatchAllowed:false});
 if(!contact)return result('reconcile_existing_contacts');
 if(contact.partnerId!==partnerId||!contactStages.includes(contact.stage)||!time(contact.lastAt)||contact.lastAt>now
   ||!sha(contact.evidenceSha256))return result('verify_contact_record');
 if(contact.stage==='prospect')return result('draft_rfq_for_operator');
 if(contact.stage==='outreach_sent')return result(now-contact.lastAt>=waitDays*DAY?'draft_followup_for_operator':'wait_for_reply');
 if(contact.stage==='reply_received')return result('extract_and_verify_reply');
 if(contact.stage==='quote_received')return result('compare_offer_and_prepare_sample');
 return result('review_catalog_readiness');
}

/** Reconciliation for already-created orders only. Evidence must come from
 * authenticated provider receipts/operator accounting records, not client JSON.
 * No webhook handling, persistence, dispatch, refund or customer notification.
 */
export function reconcileMerchDelivery({order,events=[],invoice,finance,now}={}){
 if(!id(order?.id)||!id(order.supplier)||!id(order.supplierOrderId)||!time(order.promisedLatest)
   ||!time(now)||!Array.isArray(events)||events.length>200)throw new TypeError('invalid_delivery_review');
 const blockers=[],seen=new Map(),valid=[];
 for(const e of events){
  if(e?.verified!==true||!id(e.eventId)||e.orderId!==order.id||e.supplier!==order.supplier
    ||e.supplierOrderId!==order.supplierOrderId||!sha(e.evidenceSha256)||!time(e.at)||e.at>now||!stages.includes(e.stage)){
   blockers.push('unverified_or_mismatched_event');continue;
  }
  const signature=JSON.stringify([e.stage,e.at,e.evidenceSha256]);
  if(seen.has(e.eventId)){if(seen.get(e.eventId)!==signature)blockers.push('conflicting_event_id');continue;}
  seen.set(e.eventId,signature);valid.push(e);
 }
 valid.sort((a,b)=>a.at-b.at||stages.indexOf(a.stage)-stages.indexOf(b.stage));
 let latest=null;
 for(const e of valid){
  if(latest&&stages.indexOf(e.stage)<stages.indexOf(latest.stage)){blockers.push('delivery_state_regression');continue;}
  if(latest?.stage==='delivered'&&e.stage==='delivered')continue;
  latest=e;
 }
 const status=blockers.length?'exception':latest?.stage??'awaiting_verified_event';
 const arrivalAt=latest?.stage==='delivered'?latest.at:null;
 const overdue=(arrivalAt??now)>order.promisedLatest;
 let contribution=null;
 // Realized cost requires exact verified invoice, verified ledger totals, and explicit
 // closure of returns/adjustments. Outstanding orders never show estimated profit as actual.
 if(status==='delivered'&&invoice?.verified===true&&finance?.verified===true&&finance.closed===true
   &&invoice.orderId===order.id&&invoice.supplier===order.supplier&&invoice.supplierOrderId===order.supplierOrderId
   &&finance.orderId===order.id&&invoice.currency==='EUR'&&finance.currency==='EUR'
   &&sha(invoice.evidenceSha256)&&sha(finance.evidenceSha256)){
  try { contribution=calculateMerchMargin({supplierCosts:invoice.costs,
   businessCosts:finance.businessCosts,revenueExTaxCents:finance.revenueExTaxCents,allowZeroRevenue:true}); }
  catch{blockers.push('incomplete_actual_costs');}
 }
 return {orderId:order.id,status,arrivalAt,overdue,blockers:[...new Set(blockers)],contribution,
   contributionStatus:contribution?'reconciled_before_income_tax':'unconfirmed',
   nextAction:blockers.length||overdue?'operator_exception_review':status==='delivered'?
    (contribution?'archive_reconciliation':'reconcile_invoice_and_returns'):'wait_for_verified_provider_event',
   dispatchAllowed:false,notifyAllowed:false};
}


// Customer service is a separate verified case linked to an existing paid order.
// No automatic returns rejection, refund, supplier remake or external message.
const caseKinds=new Set(['delay','lost','damaged','wrong_item','withdrawal_request','quality','other']);
const caseStates=['opened','evidence_received','supplier_review','resolution_proposed','closed'];
export function reviewMerchAfterSales({order,contactCase,events=[],now}={}){
 if(!id(order?.id)||!id(contactCase?.id)||contactCase.orderId!==order.id||!caseKinds.has(contactCase.kind)
   ||!time(contactCase.openedAt)||!time(now)||contactCase.openedAt>now||!Array.isArray(events)||events.length>100)
   throw new TypeError('invalid_support_case');
 const blockers=[],seen=new Map(),valid=[];
 for(const e of events){
  if(e?.verified!==true||!id(e.eventId)||e.caseId!==contactCase.id||e.orderId!==order.id
    ||!sha(e.evidenceSha256)||!time(e.at)||e.at<contactCase.openedAt||e.at>now||!caseStates.includes(e.stage)){
   blockers.push('unverified_or_mismatched_support_event');continue;
  }
  const signature=JSON.stringify([e.stage,e.at,e.evidenceSha256]);
  if(seen.has(e.eventId)){if(seen.get(e.eventId)!==signature)blockers.push('conflicting_support_event');continue;}
  seen.set(e.eventId,signature);valid.push(e);
 }
 valid.sort((a,b)=>a.at-b.at||caseStates.indexOf(a.stage)-caseStates.indexOf(b.stage));
 let state='opened',closedAt=null;
 for(const e of valid){
  const next=caseStates.indexOf(e.stage),previous=caseStates.indexOf(state);
  if(next<previous||next>previous+1){blockers.push('support_state_transition_invalid');continue;}
  if(state!=='closed'&&e.stage==='closed')closedAt=e.at;
  state=e.stage;
 }
 const status=blockers.length?'exception':state;
 let nextAction='collect_case_evidence';
 if(status==='exception')nextAction='operator_exception_review';
 else if(state==='evidence_received')nextAction=contactCase.kind==='withdrawal_request'?'review_customer_return_policy':'request_supplier_review';
 else if(state==='supplier_review')nextAction='prepare_resolution_for_operator';
 else if(state==='resolution_proposed')nextAction='operator_resolution_review';
 else if(state==='closed')nextAction='reconcile_case_costs_with_ledger';
 return {caseId:contactCase.id,orderId:order.id,kind:contactCase.kind,status,closedAt:status==='closed'?closedAt:null,blockers:[...new Set(blockers)],nextAction,
  refundAllowed:false,returnDenied:false,remakeAllowed:false,notifyAllowed:false,dispatchAllowed:false};
}
