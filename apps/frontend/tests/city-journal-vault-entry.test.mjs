import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../public/game/'+path,import.meta.url),'utf8');
test('journal and vault have unique direct entry buttons and handlers',()=>{const html=read('index.html'),city=read('city.mjs');for(const id of ['dailyJournalOpen','towerJournalOpen','dailyVaultOpen','towerVaultOpen']){assert.equal(html.split('id="'+id+'"').length,2);assert.ok(city.includes("$('"+id+"').onclick"));}assert.ok(city.includes("path:'./journal/index.html'"));assert.ok(city.includes("path:'./vault/index.html'"));});
test('vault is a local puzzle with no network capability in its document policy',()=>{assert.match(read('vault/index.html'),/connect-src 'none'/);assert.match(read('vault/index.html'),/aucune|Aucun wallet/);assert.match(read('journal/index.html'),/ABSTAIN/);assert.match(read('journal/index.html'),/2026-12-16.html/);});
