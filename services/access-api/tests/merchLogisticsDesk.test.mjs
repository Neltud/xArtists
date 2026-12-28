import test from 'node:test';
import assert from 'node:assert/strict';
import {planSupplierFollowup,reconcileMerchDelivery} from '../src/merchLogisticsDesk.mjs';
const now=Date.UTC(2026,11,28),day=86400000,hash='a'.repeat(64);
const order={id:'o1',supplier:'printful',supplierOrderId:'p1',promisedLatest:now-day};
const delivered={verified:true,eventId:'e1',orderId:'o1',supplier:'printful',supplierOrderId:'p1',stage:'delivered',at:now,evidenceSha256:hash};
test('no repeat outreach before follow-up date, unknown contact needs reconciliation',()=>{
 assert.equal(planSupplierFollowup({partnerId:'p',now}).nextAction,'reconcile_existing_contacts');
 const contact={partnerId:'p',stage:'outreach_sent',lastAt:now-day,evidenceSha256:hash};
 assert.equal(planSupplierFollowup({partnerId:'p',now,contact}).nextAction,'wait_for_reply');
 contact.lastAt=now-8*day;const r=planSupplierFollowup({partnerId:'p',now,contact});
 assert.equal(r.nextAction,'draft_followup_for_operator');assert.equal(r.sendAllowed,false);
});
test('late order without evidence requires exception, not invented delivery',()=>{
 const r=reconcileMerchDelivery({order,now});assert.equal(r.status,'awaiting_verified_event');assert.equal(r.overdue,true);
 assert.equal(r.contribution,null);assert.equal(r.nextAction,'operator_exception_review');
});
test('duplicate event is harmless; conflicting or unrelated verified event blocks status',()=>{
 const base={order,now,events:[delivered,structuredClone(delivered)]};
 assert.equal(reconcileMerchDelivery(base).status,'delivered');
 base.events.push({...delivered,stage:'shipped'});assert.equal(reconcileMerchDelivery(base).status,'exception');
 base.events=[{...delivered,supplierOrderId:'different'}];assert.equal(reconcileMerchDelivery(base).status,'exception');
});
test('delivered, closed verified records reconcile actual contribution, not cash VAT or gross price',()=>{
 const invoice={verified:true,orderId:'o1',supplier:'printful',supplierOrderId:'p1',currency:'EUR',evidenceSha256:hash,
  costs:{product:800,decoration:200,branding:0,shipping:350,packaging:50,nonrecoverableTaxAndDuty:0}};
 const finance={verified:true,closed:true,orderId:'o1',currency:'EUR',evidenceSha256:hash,revenueExTaxCents:2492,
  businessCosts:{paymentFee:90,returnsReserve:100,marketing:100,royalty:0,allocatedOverhead:60}};
 const input={order,events:[delivered],invoice,finance,now};
 assert.equal(reconcileMerchDelivery(input).contribution.contributionCents,742);
 finance.revenueExTaxCents=0;
 const refund=reconcileMerchDelivery(input).contribution;assert.equal(refund.contributionCents,-1750);assert.equal(refund.marginBps,null);
 finance.closed=false;assert.equal(reconcileMerchDelivery(input).contribution,null);
});
