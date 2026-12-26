import test from 'node:test';import assert from 'node:assert/strict';import {webcrypto} from 'node:crypto';
import {HEIST_SCORE,verifyHeistScore,openHeistScore} from '../public/game/city-heist-score.mjs';
test('score explicitly pinned to one source edit, all wrong sizes/hashes fail closed',async()=>{
 assert.equal(HEIST_SCORE.bytes,1777954);assert.match(HEIST_SCORE.sha256,/^[a-f0-9]{64}$/);assert.equal(HEIST_SCORE.path,'./audio/nelson-tuduri/elixir-cinematic.mp3');
 assert.equal(await verifyHeistScore(new Uint8Array(8),webcrypto.subtle),false);
 assert.equal(await verifyHeistScore(new Uint8Array(HEIST_SCORE.bytes),webcrypto.subtle),false);
});
test('same-origin verification precedes audio creation; disposal clears media',async()=>{
 const bytes=new Uint8Array(HEIST_SCORE.bytes),digest=Uint8Array.from(HEIST_SCORE.sha256.match(/../g),s=>parseInt(s,16));let made=0,cleared=0,src,fetches=0;
 const options={location:{href:'https://xartists.art/game/?film=heist',origin:'https://xartists.art'},subtle:{async digest(){return digest.buffer}},fetcher:async(url,opts)=>{fetches++;assert.equal(url,'https://xartists.art/game/audio/nelson-tuduri/elixir-cinematic.mp3');assert.equal(opts.redirect,'error');return new Response(bytes)},AudioClass:class{constructor(){made++}set src(v){src=v}pause(){}removeAttribute(){cleared++}load(){}}};
 const score=await openHeistScore(options);assert(score);assert.equal(made,1);assert.equal(src,'https://xartists.art/game/audio/nelson-tuduri/elixir-cinematic.mp3');assert.equal(fetches,1);score.dispose();score.dispose();assert.equal(cleared,1);
 assert.equal(await openHeistScore({...options,fetcher:async()=>new Response('missing',{status:404})}),null);
 assert.equal(await openHeistScore({...options,fetcher:async()=>new Response(new Uint8Array(HEIST_SCORE.bytes+1))}),null);
 assert.equal(await openHeistScore({...options,subtle:{async digest(){return new Uint8Array(32).buffer}}}),null);
 assert.equal(made,1);
});
