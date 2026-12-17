import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {transform} from 'esbuild'
const source=readFileSync(new URL('../src/config/artxContributionPolicy.ts',import.meta.url),'utf8')
const {code}=await transform(source,{loader:'ts',format:'esm',target:'es2020'})
const {ARTX_CONTRIBUTION_KINDS,ARTX_CONTRIBUTION_POLICY,artxContributionReviewRoute}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
test('cultural activities can only be routed to review, never approved automatically',()=>{
 assert.equal(ARTX_CONTRIBUTION_KINDS.length,6)
 assert.equal(ARTX_CONTRIBUTION_POLICY.status,'draft')
 assert.equal(ARTX_CONTRIBUTION_POLICY.automatedRewards,false)
 assert.equal(ARTX_CONTRIBUTION_POLICY.casinoEligible,false)
 assert.deepEqual(ARTX_CONTRIBUTION_POLICY.categories.map(c=>c.id),[...ARTX_CONTRIBUTION_KINDS])
 for(const kind of ARTX_CONTRIBUTION_KINDS)assert.equal(artxContributionReviewRoute(kind),'manual-review')
 for(const kind of ['casino','spin','jackpot','bet','casino-visit','login','transfer','',null,undefined,{},'ARTWORK'])assert.equal(artxContributionReviewRoute(kind),'excluded')
 assert.ok(ARTX_CONTRIBUTION_POLICY.evidenceRequired.includes('independent-review'))
 assert.ok(ARTX_CONTRIBUTION_POLICY.evidenceRequired.includes('duplicate-check'))
 assert.ok(ARTX_CONTRIBUTION_POLICY.evidenceRequired.includes('dao-budget-decision'))
})
