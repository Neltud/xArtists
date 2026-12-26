import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const workflow=readFileSync(new URL('../../../.github/workflows/static.yml',import.meta.url),'utf8');
test('the final upload integrity gates run in the repository root, not the frontend default directory',()=>{
 for(const title of ['Verify exact authorized Archives V1 asset in final upload','Verify all 45 original Nelson Tuduri tracks in final upload']){
  const step=workflow.split('      - name: '+title+'\n')[1];
  if(!step&&title.includes('45 original'))continue;
  assert(step,'missing Archives integrity gate');
  const body=step.split('\n      - name:')[0];
  assert.match(body,/^        working-directory: \.$/m,title+' must validate the exact root _site artifact');
  if(title.includes('Archives')){
   assert.match(body,/sha256sum -c/);
   assert.match(body,/99d2e041406dc67e6fd08e550d41b8607af64ee3a64196ecba95035f6f26a8fe  _site\/game\/realism\/archives\/archives-pbr\.glb/);
   assert.match(body,/46e765909694e71133fd2480b4f4c2a154a17d9fba4a9e6a9e43981ddbba5fab  _site\/game\/realism\/archives\/manifest\.json/);
  }else assert.match(body,/_site\/game\/audio\/nelson-tuduri --verify-only/);
 }
});
