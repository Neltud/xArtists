import {readFileSync,statSync,realpathSync} from 'node:fs'
import {resolve,relative,isAbsolute,sep} from 'node:path'
import {gzipSync,brotliCompressSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'

const levels=['info','low','moderate','high','critical']
export function summarizeAudit(report,exitCode){
 const counts=report?.metadata?.vulnerabilities
 if(![0,1].includes(exitCode)||report?.error||!counts||!levels.every(k=>Number.isSafeInteger(counts[k])&&counts[k]>=0)||!Number.isSafeInteger(counts.total)||levels.reduce((n,k)=>n+counts[k],0)!==counts.total)
  return {status:'unavailable',counts:null}
 if(exitCode===0&&counts.total>0||exitCode===1&&counts.total===0)return {status:'inconsistent',counts:null}
 return {status:counts.total?'findings':'no-reported-findings',counts:Object.fromEntries([...levels,'total'].map(k=>[k,counts[k]]))}
}
export function lockEvidence(lock){
 if(lock?.lockfileVersion!==3||!lock.packages||typeof lock.packages!=='object')throw Error('Expected npm lockfile v3')
 const selected=Object.entries(lock.packages).filter(([p,v])=>p&&!v.dev&&/\/(protobufjs|react-router|react-router-dom|@walletconnect\/sign-client)$/.test(p))
 .map(([path,v])=>({path,version:v.version}))
 return {lockfileVersion:lock.lockfileVersion,packageEntries:Object.keys(lock.packages).length-1,selected}
}
export function bundleEvidence(root,manifest){
 root=realpathSync(root)
 if(!manifest||typeof manifest!=='object'||Array.isArray(manifest))throw Error('Invalid Vite manifest')
 const entries=Object.entries(manifest).filter(([,v])=>v?.isEntry)
 if(!entries.length)throw Error('Missing Vite entry')
 const files=new Map()
 const measure=file=>{
  if(typeof file!=='string'||!file||isAbsolute(file)||file.includes('\\'))throw Error('Invalid artifact path')
  const p=realpathSync(resolve(root,file)),rel=relative(root,p)
  if(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel)||!statSync(p).isFile())throw Error('Artifact outside build')
  if(!files.has(file)){
   const raw=readFileSync(p)
   files.set(file,{file,bytes:raw.length,gzipBytes:gzipSync(raw,{level:9}).length,brotliBytes:brotliCompressSync(raw,{params:{1:5}}).length,sha256:createHash('sha256').update(raw).digest('hex')})
  }
  return files.get(file)
 }
 const results=entries.map(([key])=>{
  const seen=new Set(),assets=new Set()
  const visit=k=>{
   if(seen.has(k))return;seen.add(k)
   if(!Object.hasOwn(manifest,k))throw Error('Missing static import')
   const node=manifest[k];if(!node||typeof node.file!=='string')throw Error('Invalid manifest entry')
   if(/\.(m?js|css)$/.test(node.file))assets.add(node.file)
   for(const css of node.css??[])assets.add(css)
   for(const dependency of node.imports??[])visit(dependency)
  }
  visit(key)
  const rows=[...assets].sort().map(measure)
  return {entry:key,staticFiles:rows.map(r=>r.file),...Object.fromEntries(['bytes','gzipBytes','brotliBytes'].map(k=>[k,rows.reduce((n,r)=>n+r[k],0)]))}
 })
 for(const node of Object.values(manifest))if(typeof node?.file==='string'&&/\.(m?js|css)$/.test(node.file))measure(node.file)
 const chunks=[...files.values()].sort((a,b)=>b.bytes-a.bytes||a.file.localeCompare(b.file))
 return {entries:results,chunks,over900k:chunks.filter(x=>/\.m?js$/.test(x.file)&&x.bytes>900000).map(x=>x.file),scope:'Vite static JS/CSS dependency graph; dynamic imports, game public assets, network transfer and runtime memory excluded'}
}
function main(){
 const [mode,arg,exit]=process.argv.slice(2)
 if(mode==='audit'){
  let report;try{report=JSON.parse(readFileSync(arg,'utf8'))}catch{}
  const result=summarizeAudit(report,Number(exit))
  console.log(JSON.stringify(result,null,2))
  if(result.status==='unavailable'||result.status==='inconsistent')process.exitCode=2
 }else if(mode==='bundle'){
  const root=arg??'dist'
  const result=bundleEvidence(root,JSON.parse(readFileSync(resolve(root,'.vite/manifest.json'),'utf8')))
  console.log(JSON.stringify(result,null,2))
 }else if(mode==='lock'){
  const raw=readFileSync(arg??'package-lock.json')
  console.log(JSON.stringify({...lockEvidence(JSON.parse(raw)),sha256:createHash('sha256').update(raw).digest('hex')},null,2))
 }else throw Error('Usage: release-evidence.mjs audit FILE EXIT | bundle DIST | lock LOCKFILE')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main()
