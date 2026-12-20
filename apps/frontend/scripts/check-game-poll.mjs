import assert from 'node:assert/strict';
import {setTimeout} from 'node:timers/promises';

// Poll an observed value from Node. The browser keeps production script-src
// intact; Playwright's waitForFunction can require eval on Chromium CI builds.
export async function waitForRead(read,accept,{timeout=30000,label='browser observation'}={}){
 const until=Date.now()+timeout;
 let latest;
 while(Date.now()<until){
  latest=await read();
  if(accept(latest))return latest;
  await setTimeout(100);
 }
 assert.fail(label+' did not reach the expected state; last value: '+JSON.stringify(latest));
}
