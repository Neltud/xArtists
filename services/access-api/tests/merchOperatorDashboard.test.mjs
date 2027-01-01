import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeMerchContactRegisters,buildMerchOperatorDashboard,renderMerchDashboardHtml} from '../src/merchOperatorDashboard.mjs';
const now=Date.UTC(2026,11,28), e='a'.repeat(64);
const sent={partnerId:'supplier-1',verified:true,stage:'outreach_sent',lastAt:now-10000,evidenceSha256:e};
test('two matching agent entries deduplicate; newer reply prevents duplicate outreach',()=>{
 const rows=mergeMerchContactRegisters({operator:[sent],dot:[sent,{...sent,stage:'reply_received',lastAt:now,evidenceSha256:'b'.repeat(64)}],now});
 assert.equal(rows.length,1);assert.equal(rows[0].nextAction,'extract_and_verify_reply');assert.equal(rows[0].sendAllowed,false);
});
test('conflicts and unverified evidence block follow-up',()=>{
 let r=mergeMerchContactRegisters({operator:[sent],dot:[{...sent,stage:'prospect',lastAt:now}],now});
 assert.equal(r[0].conflict,true);assert.equal(r[0].nextAction,'verify_contact_record');
 r=mergeMerchContactRegisters({operator:[{...sent,verified:false}],now});assert.equal(r[0].conflict,true);
});
test('empty dashboard explicitly does not invent sales or margins',()=>{
 const r=buildMerchOperatorDashboard({now});
 assert.equal(r.metrics.reconciledContributionCents,null);assert.equal(r.metrics.reconciledMarginBps,null);
 assert.equal(r.checkoutAllowed,false);const html=renderMerchDashboardHtml(r);
 assert.match(html,/Non établi/);assert.match(html,/viewport/);assert.match(html,/Aucun registre importé/);
});
test('private raw data not included, malformed ids fail and duplicate orders not counted as profit',()=>{
 const order={id:'o1',supplier:'printful',supplierOrderId:'p1',promisedLatest:now};
 const r=buildMerchOperatorDashboard({operatorContacts:[{...sent,email:'private@example.test'}],deliveries:[{order},{order}],now});
 assert.equal(r.metrics.orderCount,1);assert.equal(r.metrics.reconciledCount,0);
 assert.equal(r.orders[0].status,'exception');assert.ok(!renderMerchDashboardHtml(r).includes('private@example.test'));
 assert.throws(()=>mergeMerchContactRegisters({operator:[{...sent,partnerId:'<script>'}],now}));
});
