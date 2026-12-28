import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {createCommunityServer} from './server.mjs';

test('room isolation, unique memories, restart, vote expiry and rate limiting',async t=>{
 const folder=mkdtempSync(join(process.cwd(),'.city-test-'));
 const members=['A','B','C'].map((member,i)=>({member,room:i===2?'other':'shared',token:randomBytes(32).toString('hex')}));
 const origin='https://city.example';
 let clock=0,server,url;
 const start=async()=>{
  server=createCommunityServer({file:join(folder,'community.sqlite'),members,origin,now:()=>clock});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  url='http://127.0.0.1:'+server.address().port+'/api/city-memory/';
 };
 const stop=async()=>{if(server?.listening){server.close();await once(server,'close');}};
 t.after(async()=>{await stop();rmSync(folder,{recursive:true,force:true});});
 const call=(i,action='',npc='local-0',from=origin)=>fetch(url+npc+action,{
  method:action?'POST':'GET',headers:{Origin:from,Authorization:'Bearer '+members[i]?.token}});
 await start();
 assert.equal((await call(4)).status,401);
 assert.equal((await call(0,'','local-0','https://outside.example')).status,403);
 assert.equal((await call(0,'','local-999')).status,404);
 await Promise.all([call(0,'/support'),call(1,'/support')]);
 assert.deepEqual(await (await call(0,'/oppose')).json(),{players:2,encounters:2,mood:2,today:1});
 assert.equal((await (await call(2)).json()).players,0);
 await stop();await start();
 assert.equal((await (await call(1)).json()).mood,2);
 clock+=86400000;
 assert.equal((await (await call(1,'/oppose')).json()).mood,1);
 clock+=29*86400000;
 assert.deepEqual(await (await call(0)).json(),{players:1,encounters:1,mood:-1,today:0});
 for(let i=0;i<39;i++)await call(0);
 assert.equal((await call(0)).status,429);
});
