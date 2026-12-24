// Repo-ready test for apps/frontend/tests/materialize-archives-pbr.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {reconstructArchivesPbr} from '../scripts/materialize-archives-pbr.mjs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {readFileSync,writeFileSync,linkSync,copyFileSync,mkdtempSync,readdirSync,rmSync} from 'node:fs';
const source=resolve(dirname(fileURLToPath(import.meta.url)),'../artifact-sources/archives-pbr-v1');
function fixture(t,modify){
 const dir=mkdtempSync(join(tmpdir(),'xa-pbr-part-test-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 for(const name of readdirSync(source)){
  if(modify.includes(name))writeFileSync(join(dir,name),readFileSync(join(source,name)));
  else {try{linkSync(join(source,name),join(dir,name));}catch(e){if(e.code!=='EXDEV')throw e;copyFileSync(join(source,name),join(dir,name));}}
 }
 return dir;
}
test('exact canonical Archives V1 source parts reconstruct original authorized digest without output writes',()=>{
 const r=reconstructArchivesPbr({sourceDir:source,verifyOnly:true});
 assert.deepEqual(r,{asset:'archives-pbr.glb',bytes:14962592,sha256:'99d2e041406dc67e6fd08e550d41b8607af64ee3a64196ecba95035f6f26a8fe',manifestSha256:'46e765909694e71133fd2480b4f4c2a154a17d9fba4a9e6a9e43981ddbba5fab',parts:7,verified:true});
});
test('tampered chunk and path traversal fail closed',t=>{
 const dir=fixture(t,['part-00.b64','parts.json']),part=join(dir,'part-00.b64'),bytes=readFileSync(part);
 bytes[0]=bytes[0]===65?66:65;writeFileSync(part,bytes);
 assert.throws(()=>reconstructArchivesPbr({sourceDir:dir,verifyOnly:true}),/checksum/);
 const ledgerPath=join(dir,'parts.json'),ledger=JSON.parse(readFileSync(ledgerPath));ledger.parts[0].file='../part-00.b64';writeFileSync(ledgerPath,JSON.stringify(ledger));
 assert.throws(()=>reconstructArchivesPbr({sourceDir:dir,verifyOnly:true}),/chunk order/);
});
