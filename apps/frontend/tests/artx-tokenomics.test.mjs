import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { transform } from 'esbuild';
const source=readFileSync(new URL('../src/config/artxTokenomics.ts',import.meta.url),'utf8');
const {code}=await transform(source,{loader:'ts',format:'esm',target:'es2020'});
const {ARTX_DRAFT,ARTX_UNIT,artxEconomicSummary,artxSaleScenario,artxReleaseEnvelope,formatArtxResearchAmount}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
test('ARTX approved design is distinct from DAO and network activation',()=>{
 assert.equal(ARTX_DRAFT.designApproved,true);
 assert.equal(ARTX_DRAFT.daoApproved,false);
 assert.equal(ARTX_DRAFT.tokenId,null);
 for(const key of ['saleEnabled','mintEnabled','rewardsEnabled','casinoIntegrationEnabled'])assert.equal(ARTX_DRAFT[key],false);
 assert.equal(ARTX_DRAFT.logo,'/brands/xartists-dimension.svg');
 assert(readFileSync(new URL('../public'+ARTX_DRAFT.logo,import.meta.url),'utf8').includes('M24 23H67L136 87H93Z'));
});
test('ARTX exact supply, allocations and reference USDC price',()=>{
 const s=artxEconomicSummary();
 assert.equal(ARTX_UNIT,10n**18n);
 assert.equal(s.maxAtomic,10n**27n);
 assert.equal(s.presaleAtomic,100_000_000n*ARTX_UNIT);
 assert.equal(s.allocations.reduce((n,a)=>n+a.atomic,0n),s.maxAtomic);
 assert.equal(new Set(s.allocations.map(a=>a.id)).size,6);
 assert.equal(s.fullyDilutedQuoteAtomic,25_000_000_000n);
 assert.equal(s.presaleGrossQuoteAtomic,2_500_000_000n);
 assert.equal(formatArtxResearchAmount(25n,6),'0,000025');
 assert.equal(formatArtxResearchAmount(0n,18),'0');
});
test('ARTX simulation never exceeds its tranche and rejects invalid inputs',()=>{
 assert.equal(artxSaleScenario(0).grossQuoteAtomic,0n);
 assert.equal(artxSaleScenario(5000).grossQuoteAtomic,1_250_000_000n);
 assert.equal(artxSaleScenario(10000).grossQuoteAtomic,2_500_000_000n);
 for(const invalid of [-1,10001,NaN,Infinity,1.2])assert.throws(()=>artxSaleScenario(invalid));
});
test('ARTX calendar envelopes respect the cliff and allocation bounds',()=>{
 assert.deepEqual(artxReleaseEnvelope(0),{culture:0n,team:0n,partners:0n});
 assert.equal(artxReleaseEnvelope(12).team,0n);
 assert.equal(artxReleaseEnvelope(24).culture,175_000_000n*ARTX_UNIT);
 assert.equal(artxReleaseEnvelope(24).partners,50_000_000n*ARTX_UNIT);
 const full=artxReleaseEnvelope(48);
 assert.deepEqual(full,{culture:350_000_000n*ARTX_UNIT,team:100_000_000n*ARTX_UNIT,partners:50_000_000n*ARTX_UNIT});
 assert.deepEqual(artxReleaseEnvelope(1200),full);
 for(const invalid of [-1,NaN,1.5,1201])assert.throws(()=>artxReleaseEnvelope(invalid));
});
