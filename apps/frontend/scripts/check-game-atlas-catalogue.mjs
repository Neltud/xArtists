import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Exact original catalogue from parent 125b9d9a3189ad75e387ed46135ad010639b4498.
// Atlas numeric data-site IDs are positions in this ordered catalogue.
// Bucegi and the Sacsayhuamán documentary reference are appended; the original 22 remain the
// supported shared city/atlas encounter and travel destinations.
export const LEGACY_ATLAS_NAMES=Object.freeze(["Gavrinis","Er-Grah","Table-des-Marchands","Grand Menhir brisé","Carnac Ménec","Kerlescan","Petit-Mont","Barnenez","Sanctuaire de Corseul","Pont du Gard","Arènes de Nîmes","Théâtre d’Orange","Temple de Taffeh","El Castillo, Chichén Itzá","Panthéon","Stonehenge","Plateau de Gizeh · Grande pyramide","Colisée","Forum de Pompéi","Angkor Wat","Huaca Cao Viejo","Arc d’Hadrien"]);
const LEGACY_SHA='5ab209bab5265880a95d6998e06af5e6cb5df0e2b82a1e086e02b130c0f0b3db';
const BUCEGI_SHA='b9dc98815f125582351ce32ef7eb19e5f233d41d05d1544a4ce559c5a1abb5ff';
export const BUCEGI_ATLAS_NAME='Bucegi · Babele et Sfinxul';
const SACSAY_SHA='c19a5bab5871582b98bb0fd1160d4abda86947f2f2ca90d5a6ac4d04f92b3c2d';
export const SACSAY_ATLAS_NAME='Sacsayhuamán';
const names=Object.freeze([...LEGACY_ATLAS_NAMES,BUCEGI_ATLAS_NAME,SACSAY_ATLAS_NAME]);
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function assertAtlasCatalogueData(sites){
 assert(Array.isArray(sites),'atlas catalogue must be an array');
 assert.equal(sites.length,24,'exactly the original 22 plus Bucegi and documentary Sacsayhuamán');
 assert.deepEqual(sites.map(s=>s.Site),names,'exact ordered legacy IDs, Bucegi and one Sacsayhuamán entry');
 assert.equal(new Set(sites.map(s=>s.Site)).size,24,'no duplicate destination');
 assert.equal(digest(sites.slice(0,22)),LEGACY_SHA,'all legacy catalogue metadata unchanged');
 assert.equal(digest(sites[22]),BUCEGI_SHA,'exact verified Bucegi catalogue entry');
 assert.equal(digest(sites[23]),SACSAY_SHA,'exact documentary Sacsayhuamán catalogue entry');
 return sites;
}
export async function assertAtlasCatalogueDOM(root,request,origin){
 const response=await request.get(origin+'/game/heritage/world-atlas/catalogue.json');
 assert.equal(response.status(),200);
 const sites=assertAtlasCatalogueData(await response.json());
 const cards=root.locator('#sites .site');
 assert.equal(await cards.count(),24,'all 24 destinations must be visible in the unfiltered catalogue');
 const actual=await cards.evaluateAll(rows=>rows.map(e=>({id:e.getAttribute('data-site'),name:e.querySelector('b')?.textContent})));
 assert.deepEqual(actual,sites.map((s,i)=>({id:String(i),name:s.Site})),'actual atlas DOM must contain every exact original ID/name and both appended entries once');
 assert.equal(new Set(actual.map(e=>e.id)).size,24,'no duplicate DOM site ID');
}
export async function assertBucegiAtlasLink(root,click,{marker=false}={}){
 const site=root.locator('#sites .site[data-site="22"]');
 await click(site);
 if(marker){
  const m=root.locator('g.marker[aria-label^="Bucegi · Babele et Sfinxul"]');
  for(let i=0;i<6&&await m.count()===0;i++)await click(root.locator('#plus'));
  assert.equal(await m.count(),1,'one actual Bucegi map marker at appropriate zoom');
  await click(m);
 }
 assert.equal(await root.locator('#details h2').innerText(),BUCEGI_ATLAS_NAME);
 const portal=root.locator('#details .bucegi-public-link');
 assert.equal(await portal.count(),1,'one public standalone expedition link');
 assert.equal(await portal.getAttribute('href'),'../bucegi/?mode=story');
 assert.match(await root.locator('#details .bucegi-status').innerText(),/Sans vente, transaction ni trajet réel/);
 const localLinks=await root.locator('#details a').evaluateAll(as=>as.filter(a=>a.origin===location.origin).map(a=>a.getAttribute('href')));
 assert.deepEqual(localLinks,['../bucegi/?mode=story'],'Bucegi only offers its standalone expedition, no extra local commerce or travel link');
 assert.equal(await root.locator('#details section').count(),0,'Bucegi must not render a legacy fictitious encounter or travel controls');
}
export async function assertSacsayAtlasLink(root,click){
 // The newly reviewed standalone route must be reachable from the real atlas,
 // without creating legacy encounters, local purchases, or NPC travel controls.
 await root.locator('#search').fill(SACSAY_ATLAS_NAME);
 const site=root.locator('#sites .site[data-site="23"]');assert.equal(await site.count(),1);
 await click(site);assert.equal(await root.locator('#details h2').innerText(),SACSAY_ATLAS_NAME);
 const link=root.locator('#details .archaeology-live-link');assert.equal(await link.count(),1);assert.equal(await link.getAttribute('href'),'../sacsayhuaman/?mode=story');
 const status=await root.locator('#details .archaeology-status').innerText();assert.match(status,/sans commerce ni déplacement PNJ|no commerce or NPC travel|without commerce/i);
 // The CNR viewer is a separate documentary reference, not a second certified
 // mission portal. Verify the complete allowlist, not just the presence of links.
 const documentary=root.locator('#details [data-cnr-documentary="true"] > a[data-cnr-survey-link="true"]');
 await documentary.first().waitFor({state:'visible'});
 assert.equal(await documentary.count(),1,'one independent CNR documentary link');
 assert.equal(await documentary.getAttribute('href'),'../sacsay-survey/?lang=fr&atlasLang=fr');
 assert.equal(await documentary.getAttribute('hreflang'),'fr');
 assert.equal(await documentary.innerText(),'Relief 3D mesuré · mode documentaire distinct (FR/EN)');
 assert.equal(await documentary.evaluate(a=>!a.closest('.archaeology-reference')&&!a.classList.contains('archaeology-live-link')),true,'documentary link must remain outside certified mission reference');
 const localLinks=await root.locator('#details a').evaluateAll(as=>as.filter(a=>a.origin===location.origin).map(a=>a.getAttribute('href')));
 assert.deepEqual(localLinks,['../sacsayhuaman/?mode=story','../sacsay-survey/?lang=fr&atlasLang=fr'],'exact original mission portal and distinct documentary route only; no extra commerce or travel link');
 assert.equal(await root.locator('#details .archaeology-reference').count(),1);
 await root.locator('#search').fill('');
 assert.equal(await root.locator('#sites .site').count(),24,'documentary reference creates no extra destination');
}
