import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'

// Evaluate the actual production TS display catalogue (with its real language
// order import). Tests must check both a rendered-source binding and the
// evaluated original-language disclosure, never just presence of a key.
const cache=new Map()
async function catalogue(name){
 if(!cache.has(name)){
  const entry=fileURLToPath(new URL('../../src/experience/'+name+'.ts',import.meta.url))
  const result=buildSync({entryPoints:[entry],bundle:true,format:'esm',platform:'node',write:false,logLevel:'silent'})
  cache.set(name,import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64')))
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
