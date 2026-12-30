import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as nodeModule from 'node:module'
import {fileURLToPath} from 'node:url'

// Evaluate actual production TS display catalogues and language order.
// Bare Node 22 supports native type stripping; installed Node 20 uses esbuild.
const nativeStrip=typeof nodeModule.stripTypeScriptTypes==='function'?nodeModule.stripTypeScriptTypes:null
const encodeModule=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64')
const typesUrl=nativeStrip?encodeModule(nativeStrip(readFileSync(new URL('../../src/i18n/types.ts',import.meta.url),'utf8'))):null
const buildSync=nativeStrip?null:(await import('esbuild')).buildSync
const cache=new Map()
async function catalogue(name){
 if(!cache.has(name)){
  const entry=new URL('../../src/experience/'+name+'.ts',import.meta.url)
  if(nativeStrip){
   const source=readFileSync(entry,'utf8')
   const typesImport="'../i18n/types'"
   assert.equal(source.split(typesImport).length,2,`Expected exactly one real language order import: ${name}`)
   cache.set(name,import(encodeModule(nativeStrip(source.replace(typesImport,JSON.stringify(typesUrl))))))
  }else{
   const result=buildSync({entryPoints:[fileURLToPath(entry)],bundle:true,format:'esm',platform:'node',write:false,logLevel:'silent'})
   cache.set(name,import(encodeModule(result.outputFiles[0].contents)))
  }
 }
 return cache.get(name)
}
const [genesis,art]=await Promise.all([catalogue('genesisCopy'),catalogue('artMarketCopy')])

export function assertGenesisCopy(source,key,expected,lang='fr'){
 assert.ok(source.includes(`genesisCopy(lang,'${key}')`),`Genesis UI binding missing: ${key}`)
 const value=genesis.genesisCopy(lang,key)
 assert.equal(typeof value,'string')
 assert.match(value,expected)
}
export function assertGenesisTemplate(source,key,values,expected,lang='fr'){
 assert.ok(source.includes(`genesisTemplate(lang,'${key}',`),`Genesis UI template binding missing: ${key}`)
 const value=genesis.genesisTemplate(lang,key,values)
 assert.equal(typeof value,'string')
 assert.match(value,expected)
}
export function assertArtMarketCopy(source,key,expected,lang='fr'){
 assert.ok(source.includes(`artMarketCopy(lang,'${key}')`),`Art market UI binding missing: ${key}`)
 const value=art.artMarketCopy(lang,key)
 assert.equal(typeof value,'string')
 assert.match(value,expected)
}
