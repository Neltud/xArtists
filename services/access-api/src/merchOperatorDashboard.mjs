import {planSupplierFollowup,reconcileMerchDelivery,reviewMerchAfterSales} from './merchLogisticsDesk.mjs';
const stages=['prospect','outreach_sent','reply_received','quote_received','sample_approved'];
const id=v=>typeof v==='string'&&/^[a-zA-Z0-9._:-]{1,128}$/.test(v);
const sha=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const time=v=>Number.isSafeInteger(v)&&v>0;
const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/** Merge private operator and Dot snapshots using canonical partner ids.
 * Neither author is automatically trusted: evidence must be verified upstream.
 * Conflicting histories block follow-ups. No contact data is persisted or sent.
 */
export function mergeMerchContactRegisters({operator=[],dot=[],now}={}){
 if(!time(now)||!Array.isArray(operator)||!Array.isArray(dot)||operator.length+dot.length>1000)throw new TypeError('invalid_contact_register');
 const groups=new Map();
 for(const entry of [...operator,...dot]){
  if(!id(entry?.partnerId))throw new TypeError('invalid_partner_id');
  const current=groups.get(entry.partnerId)||[];
  current.push(entry);groups.set(entry.partnerId,current);
 }
 const rows=[];
 for(const [partnerId,entries] of groups){
  const valid=entries.filter(e=>e.verified===true&&stages.includes(e.stage)&&time(e.lastAt)&&e.lastAt<=now&&sha(e.evidenceSha256));
  valid.sort((a,b)=>a.lastAt-b.lastAt);
  let conflict=valid.length!==entries.length;
  for(let i=1;i<valid.length;i++){
   const a=valid[i-1],b=valid[i];
   if(stages.indexOf(b.stage)<stages.indexOf(a.stage)||
      (a.lastAt===b.lastAt&&(a.stage!==b.stage||a.evidenceSha256!==b.evidenceSha256)))conflict=true;
  }
  const last=valid.at(-1);
  const contact=last?{partnerId,stage:last.stage,lastAt:last.lastAt,evidenceSha256:last.evidenceSha256}:null;
  rows.push({partnerId,contact,conflict,nextAction:conflict?'verify_contact_record':
    planSupplierFollowup({partnerId,contact,now}).nextAction,sendAllowed:false});
 }
 return rows.sort((a,b)=>a.partnerId.localeCompare(b.partnerId));
}

/** Read-only local projection. No PII, provider credentials or messages are emitted.
 * Figures describe the verified subset supplied by an operator, never global sales.
 */
export function buildMerchOperatorDashboard({operatorContacts=[],dotContacts=[],deliveries=[],supportCases=[],now}={}){
 if(!time(now)||!Array.isArray(deliveries)||deliveries.length>1000||!Array.isArray(supportCases)||supportCases.length>1000)throw new TypeError('invalid_dashboard_input');
 const contacts=mergeMerchContactRegisters({operator:operatorContacts,dot:dotContacts,now});
 const groups=new Map();
 for(const record of deliveries){
  if(!id(record?.order?.id))throw new TypeError('invalid_order_id');
  const list=groups.get(record.order.id)||[];list.push(record);groups.set(record.order.id,list);
 }
 const orders=[];
 for(const [orderId,items] of groups){
  if(items.length!==1){orders.push({orderId,status:'exception',overdue:null,contribution:null,
    blockers:['duplicate_order_snapshot'],nextAction:'operator_exception_review'});continue;}
  try{orders.push(reconcileMerchDelivery({...items[0],now}));}
  catch{orders.push({orderId,status:'exception',overdue:null,contribution:null,
    blockers:['invalid_order_snapshot'],nextAction:'operator_exception_review'});}
 }
 const supportGroups=new Map();
 for(const entry of supportCases){
  const c=entry?.contactCase;if(!id(c?.id)||!id(c.orderId))throw new TypeError('invalid_support_record');
  const list=supportGroups.get(c.id)||[];list.push(entry);supportGroups.set(c.id,list);
 }
 const support=[];
 for(const [caseId,items] of supportGroups){
  const c=items[0].contactCase,record=groups.get(c.orderId);
  if(items.length!==1||record?.length!==1){for(const orderId of new Set(items.map(x=>x.contactCase.orderId)))support.push({caseId,orderId,status:'exception',nextAction:'operator_exception_review'});continue;}
  try{support.push(reviewMerchAfterSales({order:record[0].order,contactCase:c,events:items[0].events,now}));}
  catch{support.push({caseId,orderId:c.orderId,status:'exception',nextAction:'operator_exception_review'});}
 }
 const unresolvedOrders=new Set(support.filter(c=>{const closed=groups.get(c.orderId)?.[0]?.finance?.closedAt;return c.status!=='closed'||!time(c.closedAt)||!time(closed)||closed<c.closedAt||closed>now;}).map(c=>c.orderId));
 for(const o of orders)if(unresolvedOrders.has(o.orderId)){
  o.contribution=null;o.contributionStatus='unconfirmed';o.nextAction='reconcile_case_costs_with_ledger';
 }
 const reconciled=orders.filter(o=>o.contribution!==null);
 const netCents=reconciled.reduce((s,o)=>s+o.contribution.contributionCents,0);
 const totalCosts=reconciled.reduce((s,o)=>s+o.contribution.totalCostCents,0);
 const revenue=netCents+totalCosts;
 return {schema:'xartists_merch_dashboard/v1',generatedAt:now,scope:'operator_import_only',
  contacts:contacts.map(({partnerId,contact,conflict,nextAction})=>({partnerId,stage:contact?.stage??null,
   lastAt:contact?.lastAt??null,conflict,nextAction})),
  orders,support,metrics:{contactCount:contacts.length,contactConflictCount:contacts.filter(x=>x.conflict).length,
   orderCount:orders.length,supportCount:support.length,supportOpenCount:support.filter(c=>c.status!=='closed').length,overdueCount:orders.filter(x=>x.overdue===true).length,reconciledCount:reconciled.length,
   reconciledContributionCents:reconciled.length?netCents:null,
   reconciledMarginBps:reconciled.length&&revenue>0?Math.floor(netCents*10000/revenue):null},
  sendAllowed:false,dispatchAllowed:false,checkoutAllowed:false};
}
const labels={prospect:'Prospect',outreach_sent:'Contact envoyé',reply_received:'Réponse reçue',quote_received:'Devis reçu',
 sample_approved:'Échantillon validé',awaiting_verified_event:'En attente',accepted:'Acceptée',production:'Production',shipped:'Expédiée',
 delivered:'Livrée',exception:'À vérifier',reconcile_existing_contacts:'Rapprocher les contacts',verify_contact_record:'Vérifier le dossier',
 draft_rfq_for_operator:'Préparer un devis',wait_for_reply:'Attendre une réponse',draft_followup_for_operator:'Préparer une relance',
 extract_and_verify_reply:'Vérifier la réponse',compare_offer_and_prepare_sample:'Comparer et préparer l’échantillon',review_catalog_readiness:'Vérifier le catalogue',
 operator_exception_review:'Vérifier l’exception',reconcile_invoice_and_returns:'Rapprocher facture et retours',
 opened:'Ouvert',evidence_received:'Preuves reçues',supplier_review:'Examen fournisseur',resolution_proposed:'Résolution proposée',closed:'Clos',collect_case_evidence:'Collecter les preuves',review_customer_return_policy:'Examiner la demande de retour',request_supplier_review:'Préparer examen fournisseur',prepare_resolution_for_operator:'Préparer une résolution',operator_resolution_review:'Valider la résolution',reconcile_case_costs_with_ledger:'Rapprocher le coût du SAV',archive_reconciliation:'Archiver le rapprochement',wait_for_verified_provider_event:'Attendre la preuve fournisseur'};
const label=v=>esc(labels[v]??v??'—');
const eur=v=>Number.isSafeInteger(v)?new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(v/100):'Non établi';
/** Private, static, mobile-readable report rendered without remote scripts or assets. */
export function renderMerchDashboardHtml(dashboard){
 const m=dashboard.metrics;
 const stats=[['Contacts importés',m.contactCount],['Conflits contacts',m.contactConflictCount],
  ['Commandes importées',m.orderCount],['Dossiers SAV ouverts',m.supportOpenCount],['Retards constatés',m.overdueCount],['Commandes rapprochées',m.reconciledCount],
  ['Contribution rapprochée',eur(m.reconciledContributionCents)],['Taux sur sous-ensemble rapproché',
   Number.isSafeInteger(m.reconciledMarginBps)?(m.reconciledMarginBps/100).toFixed(2)+' %':'Non établi']];
 const contactRows=dashboard.contacts.map(c=>'<tr><td>'+esc(c.partnerId)+'</td><td>'+label(c.stage)+'</td><td>'+label(c.nextAction)+'</td></tr>').join('');
 const orderRows=dashboard.orders.map(o=>'<tr><td>'+esc(o.orderId)+'</td><td>'+label(o.status)+'</td><td>'+esc(o.overdue===true?'Oui':o.overdue===false?'Non':'Non établi')+'</td><td>'+esc(eur(o.contribution?.contributionCents))+'</td><td>'+label(o.nextAction)+'</td></tr>').join('');
 const supportRows=dashboard.support.map(c=>'<tr><td>'+esc(c.caseId)+'</td><td>'+esc(c.orderId)+'</td><td>'+label(c.status)+'</td><td>'+label(c.nextAction)+'</td></tr>').join('');
 return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>xArtists · Gestion commerciale</title><style>'+
 ':root{color-scheme:dark;font:16px system-ui;background:#15101d;color:#f5eef9}*{box-sizing:border-box}main{max-width:1100px;margin:auto;padding:clamp(16px,4vw,36px)}h1{font-size:clamp(1.7rem,4vw,2.4rem)}h2{font-size:1.2rem;margin-top:2rem}.muted{color:#c1b4cb;line-height:1.6}.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));gap:10px}.stat{background:#251c32;border:1px solid #49385a;border-radius:12px;padding:14px}.stat span{display:block;color:#c1b4cb;font-size:.88rem}.stat strong{display:block;margin-top:8px;font-size:1.3rem;overflow-wrap:anywhere}.table{overflow-x:auto;border:1px solid #49385a;border-radius:12px}table{width:100%;border-collapse:collapse;min-width:500px}th,td{text-align:left;padding:13px;border-bottom:1px solid #49385a;overflow-wrap:anywhere}th{background:#251c32}tr:last-child td{border:0}.empty{color:#c1b4cb;padding:12px}</style></head><body><main><h1>Gestion commerciale xArtists</h1><p class="muted">Données privées importées et rapprochements disponibles. Pas de vente, d’envoi ou de commande depuis cet écran. Contribution avant impôt sur les bénéfices.</p><div class="stats">'+
 stats.map(([k,v])=>'<div class="stat"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('')+
 '</div><h2>Fournisseurs et contacts</h2><div class="table" tabindex="0" role="region" aria-label="Contacts"><table><thead><tr><th>Référence</th><th>État</th><th>Action proposée</th></tr></thead><tbody>'+ (contactRows||'<tr><td colspan="3" class="empty">Aucun registre importé.</td></tr>')+
 '</tbody></table></div><h2>Livraisons et marges rapprochées</h2><div class="table" tabindex="0" role="region" aria-label="Livraisons"><table><thead><tr><th>Commande</th><th>État</th><th>Retard</th><th>Contribution</th><th>Action proposée</th></tr></thead><tbody>'+(orderRows||'<tr><td colspan="5" class="empty">Aucune commande importée.</td></tr>')+'</tbody></table></div><h2>Service après-vente</h2><div class="table" tabindex="0" role="region" aria-label="Service après-vente"><table><thead><tr><th>Dossier</th><th>Commande</th><th>État</th><th>Action proposée</th></tr></thead><tbody>'+(supportRows||'<tr><td colspan="4" class="empty">Aucun dossier SAV importé.</td></tr>')+'</tbody></table></div></main></body></html>';
}

