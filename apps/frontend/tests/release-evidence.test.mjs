import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,rmSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {summarizeAudit,lockEvidence,bundleEvidence} from '../scripts/release-evidence.mjs'
const audit=(critical=0)=>({metadata:{vulnerabilities:{info:0,low:0,moderate:0,high:0,critical,total:critical}}})
test('audit findings never equal an unavailable or inconsistent report',()=>{
 assert.equal(summarizeAudit(audit(),0).status,'no-reported-findings')
 assert.equal(summarizeAudit(audit(1),1).status,'findings')
 assert.equal(summarizeAudit(audit(1),0).status,'inconsistent')
 assert.equal(summarizeAudit(audit(),1).status,'inconsistent')
 for(const value of [null,{}, {error:{code:'E503'}},audit(-1)])assert.equal(summarizeAudit(value,1).status,'unavailable')
})
test('lock evidence retains duplicate installed versions, excludes dev-only',()=>{
 const r=lockEvidence({lockfileVersion:3,packages:{'':{},'node_modules/protobufjs':{version:'7.2.6'},'node_modules/other/node_modules/protobufjs':{version:'7.4.0'},'node_modules/react-router':{version:'6',dev:true}}})
 assert.equal(r.packageEntries,3);assert.deepEqual(r.selected.map(v=>v.version),['7.2.6','7.4.0'])
})
test('bundle counts static shared imports once, excludes dynamic imports from startup, measures real compression',()=>{
 const root=mkdtempSync(join(tmpdir(),'xa-evidence-'))
 try{
  mkdirSync(join(root,'assets'))
  for(const name of ['entry.js','shared.js','other.js','style.css','lazy.js'])writeFileSync(join(root,'assets',name),'abc '.repeat(400))
  const manifest={entry:{file:'assets/entry.js',isEntry:true,imports:['shared','other'],dynamicImports:['lazy'],css:['assets/style.css']},shared:{file:'assets/shared.js'},other:{file:'assets/other.js',imports:['shared'],css:['assets/style.css']},lazy:{file:'assets/lazy.js'}}
  const r=bundleEvidence(root,manifest)
  assert.equal(r.entries[0].staticFiles.length,4);assert.equal(r.entries[0].bytes,6400);assert(r.entries[0].gzipBytes<6400);assert(r.entries[0].brotliBytes<6400)
  assert.equal(r.chunks.length,5);assert(!r.entries[0].staticFiles.includes('assets/lazy.js'))
  assert.throws(()=>bundleEvidence(root,{entry:{file:'assets/entry.js',isEntry:true,imports:['absent']}}))
  assert.throws(()=>bundleEvidence(root,{entry:{file:'../outside.js',isEntry:true}}))
 }finally{rmSync(root,{recursive:true,force:true})}
})
