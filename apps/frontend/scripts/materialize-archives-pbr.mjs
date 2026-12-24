/** Deterministically reconstruct previously authorized Archives V1 asset.
 * Transport only: no conversion, no network, no Blender, no external resources.
 */
import {createHash} from 'node:crypto';
import {readFileSync,lstatSync,readdirSync,mkdirSync,writeFileSync,renameSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const SHA='99d2e041406dc67e6fd08e550d41b8607af64ee3a64196ecba95035f6f26a8fe';
const MANIFEST_SHA='46e765909694e71133fd2480b4f4c2a154a17d9fba4a9e6a9e43981ddbba5fab';
const BYTES=14962592, CHUNK=2400000, PARTS=Math.ceil(BYTES/CHUNK), MAX=3500000;
const digest=b=>createHash('sha256').update(b).digest('hex');
function boundedRead(dir,name,max){
 const path=join(dir,name),info=lstatSync(path);
 assert(info.isFile()&&!info.isSymbolicLink()&&info.size>0&&info.size<=max,'invalid or oversized transport file: '+name);
 return readFileSync(path);
}
export function reconstructArchivesPbr({sourceDir,outputDir,verifyOnly=false}){
 const ledger=JSON.parse(boundedRead(sourceDir,'parts.json',65536));
 assert.equal(ledger.schema,1);assert.equal(ledger.asset,'archives-pbr.glb');assert.equal(ledger.sha256,SHA);assert.equal(ledger.bytes,BYTES);assert.equal(ledger.chunkRawBytes,CHUNK);assert.equal(ledger.assetManifestSha256,MANIFEST_SHA);
 assert(Array.isArray(ledger.parts)&&ledger.parts.length===PARTS,'wrong part count');
 const names=Array.from({length:PARTS},(_,i)=>'part-'+String(i).padStart(2,'0')+'.b64');
 assert.deepEqual(readdirSync(sourceDir).filter(x=>x.endsWith('.b64')).sort(),names,'unexpected or missing chunks');
 const chunks=[];
 for(let i=0;i<PARTS;i++){
  const p=ledger.parts[i],expectedBytes=Math.min(CHUNK,BYTES-i*CHUNK),encodedBytes=4*Math.ceil(expectedBytes/3);
  assert.equal(p.file,names[i],'chunk order/path');assert.equal(p.rawBytes,expectedBytes);assert.equal(p.encodedBytes,encodedBytes);
  const bytes=boundedRead(sourceDir,names[i],MAX);
  assert.equal(bytes.length,encodedBytes,'encoded length');assert.equal(digest(bytes),p.encodedSha256,'encoded checksum');
  const raw=Buffer.from(bytes.toString('ascii'),'base64');
  assert.equal(raw.length,expectedBytes,'raw length');assert.equal(digest(raw),p.rawSha256,'raw checksum');
  assert(bytes.equals(Buffer.from(raw.toString('base64'),'ascii')),'noncanonical base64');
  chunks.push(raw);
 }
 const binary=Buffer.concat(chunks,BYTES);
 assert.equal(binary.length,BYTES);assert.equal(digest(binary),SHA,'full original checksum');
 assert.equal(binary.readUInt32LE(0),0x46546c67,'GLB magic');assert.equal(binary.readUInt32LE(4),2,'GLB version');assert.equal(binary.readUInt32LE(8),BYTES,'GLB length');
 const manifest=boundedRead(sourceDir,'asset-manifest.json',65536);
 assert.equal(digest(manifest),MANIFEST_SHA,'original manifest checksum');
 const meta=JSON.parse(manifest);
 assert.equal(meta.schema,1);assert.equal(meta.sha256,SHA);assert.equal(meta.bytes,BYTES);
 if(!verifyOnly){
  assert(outputDir,'output directory required');mkdirSync(outputDir,{recursive:true});
  // Write into an output-only staging name; failed checks occur before writes.
  const tmpGlb=join(outputDir,'.archives-pbr.glb.'+process.pid+'.tmp'),tmpManifest=join(outputDir,'.manifest.json.'+process.pid+'.tmp');
  try{writeFileSync(tmpGlb,binary,{flag:'wx'});writeFileSync(tmpManifest,manifest,{flag:'wx'});renameSync(tmpGlb,join(outputDir,'archives-pbr.glb'));renameSync(tmpManifest,join(outputDir,'manifest.json'));}
  finally{rmSync(tmpGlb,{force:true});rmSync(tmpManifest,{force:true});}
 }
 return {asset:'archives-pbr.glb',bytes:binary.length,sha256:SHA,manifestSha256:MANIFEST_SHA,parts:PARTS,verified:true};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const sourceDir=resolve(process.argv[2]??'artifact-sources/archives-pbr-v1'),outputDir=resolve(process.argv[3]??'dist/game/realism/archives');
 console.log(JSON.stringify(reconstructArchivesPbr({sourceDir,outputDir}),null,2));
}
