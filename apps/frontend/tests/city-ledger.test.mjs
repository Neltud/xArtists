import test from 'node:test';
import assert from 'node:assert/strict';
import {culturalActivityLedger,readProjectArtxMetadata} from '../public/game/city-ledger.mjs';
test('activity projection cannot double-award or add unknown/undiscovered events',()=>{
 const ledger=culturalActivityLedger({
  visited:['museum','museum','unlisted'],solved:['museum','museum','vault'],
  inspected:['museum:0','museum:0','museum:modern:1','museum:unlisted:1','vault:2'],
 },['museum','vault']);
 assert.equal(ledger.total,120);
 assert.equal(ledger.unit,'XP');
 assert.equal(ledger.transferable,false);
 assert.equal(ledger.valueInMoney,null);
 assert.deepEqual(ledger.rows.map(x=>x.points),[10,100,10]);
});
const configured={identifier:'ARTX-012abc',owner:'erd1'+'a'.repeat(58),provenanceUrl:'https://xartists.art/verified-artx'};
test('off, unverified/impersonator identity and wrong provenance never trigger network',async()=>{
 let called=0;const fetchImpl=async()=>{called++;throw Error('must not fetch')};
 assert.equal((await readProjectArtxMetadata({approvedIdentity:configured,fetchImpl})).reason,'off');
 for(const approvedIdentity of [null,{...configured,identifier:'ARTX-aca3ea'},{...configured,owner:'junk'},{...configured,provenanceUrl:'https://xartists.art.evil.test/'}]){
  assert.equal((await readProjectArtxMetadata({enabled:true,approvedIdentity,fetchImpl})).reason,'unverified_project_identity');
 }
 assert.equal(called,0);
});
test('only exact expected ID, current owner and fungible token return a read-only record',async()=>{
 const fixture={...configured,ticker:configured.identifier,type:'FungibleESDT',decimals:18};
 async function run(value){return readProjectArtxMetadata({enabled:true,approvedIdentity:configured,fetchImpl:async(url,opts)=>{
  assert.equal(url,'https://api.multiversx.com/tokens/'+configured.identifier);assert.equal(opts.redirect,'error');
  return Response.json(value);
 }});}
 assert.equal((await run(fixture)).status,'verified_read_only');
 assert.equal((await run({...fixture,owner:'erd1'+'q'.repeat(58)})).reason,'issuer_or_identity_mismatch');
 assert.equal((await run({...fixture,type:'NonFungibleESDT'})).status,'unavailable');
});

import {addLocalActivityBlock,inspectLocalBlocks} from '../public/game/city-ledger.mjs';
test('successive local snapshots link only on XP changes and detect modified stored rows',async()=>{
 const first=await addLocalActivityBlock([],10,100);
 assert.equal(first.blocks.length,1);
 const unchanged=await addLocalActivityBlock(first.blocks,10,110);
 assert.equal(unchanged.blocks.length,1);
 const second=await addLocalActivityBlock(unchanged.blocks,110,120);
 assert.equal(second.blocks.length,2);
 assert.equal(second.blocks[1].previous,first.blocks[0].digest);
 assert.equal((await inspectLocalBlocks(second.blocks)).ok,true);
 const edited=structuredClone(second.blocks);edited[0].points=99;
 assert.deepEqual(await inspectLocalBlocks(edited),{ok:false,blocks:[]});
});
