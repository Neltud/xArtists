import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'

// Evaluate the real production TS display catalogue and its language order
// without npm dependencies. The snapshot safety workflow runs bare Node 22.
const moduleUrl=source=>'data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source)).toString('base64')
const typesSource=readFileSync(new URL('../../src/i18n/types.ts',import.meta.url),'utf8')
const typesUrl=moduleUrl(typesSource)
const cache=new Map()
async function catalogue(name){
 if(!cache.has(name)){
  const source=readFileSync(new URL('../../src/experience/'+name+'.ts',import.meta.url),'utf8')
  const typesImport="'../i18n/types'"
  assert.equal(source.split(typesImport).length,2,`Expected exactly one real language order import: ${name}`)
  cache.set(name,import(moduleUrl(source.replace(typesImport,JSON.stringify(typesUrl)))))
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
