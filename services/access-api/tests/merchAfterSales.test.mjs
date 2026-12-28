import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewMerchAfterSales} from '../src/merchLogisticsDesk.mjs';
import {buildMerchOperatorDashboard,renderMerchDashboardHtml} from '../src/merchOperatorDashboard.mjs';
const now=Date.UTC(2026,11,28),hash='a'.repeat(64),order={id:'order-1',supplier:'printful',supplierOrderId:'p1',promisedLatest:now};
const contactCase={id:'case-1',orderId:order.id,kind:'withdrawal_request',openedAt:now-10000};
const e=(stage,eventId='e1')=>({stage,eventId,verified:true,caseId:contactCase.id,orderId:order.id,at:now,evidenceSha256:hash});
test('withdrawal request assessed, never automatically denied or refunded',()=>{
 const r=reviewMerchAfterSales({order,contactCase,now,events:[e('evidence_received')]});
 assert.equal(r.status,'evidence_received');assert.equal(r.nextAction,'review_customer_return_policy');
 assert.equal(r.returnDenied,false);assert.equal(r.refundAllowed,false);assert.equal(r.remakeAllowed,false);
});
test('mismatched and out-of-order support events quarantine the case',()=>{
 const r=reviewMerchAfterSales({order,contactCase,now,events:[e('closed'),{...e('evidence_received','e2'),orderId:'other'}]});
 assert.equal(r.status,'exception');assert.ok(r.blockers.includes('support_state_transition_invalid'));
 assert.ok(r.blockers.includes('unverified_or_mismatched_support_event'));
});
test('open case is visible in private dashboard and prevents closed margin assertion',()=>{
 const event={verified:true,eventId:'delivery',orderId:order.id,supplier:order.supplier,supplierOrderId:order.supplierOrderId,
 stage:'delivered',at:now,evidenceSha256:hash};
 const invoice={verified:true,orderId:order.id,supplier:order.supplier,supplierOrderId:order.supplierOrderId,currency:'EUR',evidenceSha256:hash,
 costs:{product:800,decoration:200,branding:0,shipping:350,packaging:50,nonrecoverableTaxAndDuty:0}};
 const finance={verified:true,closed:true,orderId:order.id,currency:'EUR',evidenceSha256:hash,revenueExTaxCents:2492,
 businessCosts:{paymentFee:90,returnsReserve:100,marketing:100,royalty:0,allocatedOverhead:60}};
 const input={now,deliveries:[{order,events:[event],invoice,finance}],supportCases:[{contactCase,events:[]}]};
 const r=buildMerchOperatorDashboard(input);
 assert.equal(r.metrics.supportOpenCount,1);assert.equal(r.metrics.reconciledCount,0);
 assert.equal(r.orders[0].contribution,null);assert.match(renderMerchDashboardHtml(r),/Service après-vente/);
 input.supportCases=[];assert.equal(buildMerchOperatorDashboard(input).metrics.reconciledContributionCents,742);
});
