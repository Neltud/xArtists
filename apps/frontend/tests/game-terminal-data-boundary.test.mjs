import test from 'node:test';
import assert from 'node:assert/strict';
import {permittedGameSnapshot} from '../scripts/check-game-terminal-quotes.mjs';
const origin='https://test.xartists.art';
const req=(url,frame,method='GET')=>({url:()=>url,frame:()=>({url:()=>frame}),method:()=>method});
test('only the exact same-origin published snapshot in the game frame is exempt from the quote guard',()=>{
 const snapshot=origin+'/data/live_news.json',game=origin+'/game/?place=lia';
 assert(permittedGameSnapshot(req(snapshot,game),origin));
 for(const row of [req(snapshot,origin+'/intelligence/xorus/?world=3d'),req(snapshot,game,'POST'),req(snapshot+'?provider=external',game),req('https://other.invalid/data/live_news.json',game),req(origin+'/v1/xorus/analysis',game),req(snapshot,'https://other.invalid/game/'),req(snapshot,'about:blank')])assert.equal(permittedGameSnapshot(row,origin),false);
});
