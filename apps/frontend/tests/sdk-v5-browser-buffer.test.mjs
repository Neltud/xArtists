import {buildSync} from 'esbuild';import {runInNewContext} from 'node:vm';import test from 'node:test';import assert from 'node:assert/strict';
test('browser Buffer shim provides only the pinned byte encoding where no Node global exists',()=>{
 const {outputFiles}=buildSync({entryPoints:['src/lib/mxBrowserBuffer.ts'],bundle:true,platform:'browser',format:'iife',write:false});const sandbox={};runInNewContext(outputFiles[0].text,sandbox);assert.equal(runInNewContext("Buffer.from('ESDTNFTTransfer@01').toString('base64')",sandbox),'RVNEVE5GVFRyYW5zZmVyQDAx');
 const existing={Buffer:{existing:true}};runInNewContext(outputFiles[0].text,existing);assert.equal(existing.Buffer.existing,true);
});
