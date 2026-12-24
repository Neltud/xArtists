/** Reassemble the artist's authorized existing MP3 files byte-for-byte; never generate music. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,lstatSync,readdirSync,mkdirSync,writeFileSync,renameSync,rmSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const sha=b=>createHash('sha256').update(b).digest('hex');
const nameOK=n=>typeof n==='string'&&/^[a-z0-9][a-z0-9-]{0,95}\.mp3$/.test(n);
const hex=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const MANIFEST_SHA='76f72563f1055d72a856e0f0a9718afe886140c9d300a4a18b0f33ac9a0ee626',PROVENANCE_SHA='9bbc3dfda5fe215dc8b8fd6edee5ade66196b84c056790eb28d6704b8c8dfc63',PARTS_SHA='f7458ba20bca6c8587c5efb96c76c29a2a21fe91b80be9ffd4dc7b66d69e1838';
const CHUNK=2400000,MAX=4*Math.ceil(CHUNK/3),TRACK_LIMIT=12*1024*1024;
function read(dir,name,max){const p=join(dir,name),i=lstatSync(p);assert(i.isFile()&&!i.isSymbolicLink()&&i.size>0&&i.size<=max,'invalid bounded file: '+name);return readFileSync(p)}
function declared(p){assert(nameOK(p.file)&&hex(p.sha256)&&Number.isSafeInteger(p.bytes)&&p.bytes>0&&p.bytes<=TRACK_LIMIT,'invalid track');return p}
export function materializeOriginalMusic({sourceDir,outputDir,verifyOnly=false,requireOutput=false}){
 const lb=read(sourceDir,'parts.json',131072),mb=read(outputDir,'manifest.json',65536),pb=read(outputDir,'PROVENANCE.json',131072);assert.equal(sha(lb),PARTS_SHA,'transport ledger checksum');assert.equal(sha(mb),MANIFEST_SHA,'public catalogue checksum');assert.equal(sha(pb),PROVENANCE_SHA,'original file provenance checksum');
 const ledger=JSON.parse(lb),manifest=JSON.parse(mb),provenance=JSON.parse(pb);
 assert.equal(ledger.schema,1);assert.equal(ledger.credit,'Nelson Tuduri');assert.equal(ledger.chunkRawBytes,CHUNK);assert.equal(manifest.version,1);assert.equal(manifest.credit,'Nelson Tuduri');
 assert(Array.isArray(manifest.tracks)&&Array.isArray(provenance)&&manifest.tracks.length===45&&provenance.length===45,'expected 45 distinct full tracks');
 const files=new Set(manifest.tracks.map(t=>{assert(nameOK(t.file));return t.file}));assert.equal(files.size,45);
 const full=new Map(provenance.map(p=>[declared(p).file,p]));assert.equal(full.size,45);assert.deepEqual([...full.keys()].sort(),[...files].sort());
 assert(Array.isArray(ledger.tracks)&&ledger.tracks.length===9);
 const packed=new Set(),parts=new Set(),ready=[];
 for(const t of ledger.tracks){declared(t);assert(!packed.has(t.file),'duplicate transport');packed.add(t.file);const meta=full.get(t.file);assert(meta&&meta.bytes===t.bytes&&meta.sha256===t.sha256,'transport/provenance mismatch');assert(t.bytes>3550000);
  assert(Array.isArray(t.parts)&&t.parts.length===Math.ceil(t.bytes/CHUNK),'wrong part count');const chunks=[];
  for(let i=0;i<t.parts.length;i++){const p=t.parts[i],n=t.file.slice(0,-4)+'.part-'+String(i).padStart(2,'0')+'.b64',rawLen=Math.min(CHUNK,t.bytes-i*CHUNK),encodedLen=4*Math.ceil(rawLen/3);assert.equal(p.file,n);assert(!parts.has(n));parts.add(n);assert.equal(p.rawBytes,rawLen);assert.equal(p.encodedBytes,encodedLen);assert(hex(p.rawSha256)&&hex(p.encodedSha256));
   const b=read(sourceDir,n,MAX);assert.equal(b.length,encodedLen);assert.equal(sha(b),p.encodedSha256);const raw=Buffer.from(b.toString('ascii'),'base64');assert.equal(raw.length,rawLen);assert.equal(sha(raw),p.rawSha256);assert(b.equals(Buffer.from(raw.toString('base64'),'ascii')),'noncanonical encoding');chunks.push(raw);
  }
  const bytes=Buffer.concat(chunks,t.bytes);assert.equal(sha(bytes),meta.sha256,'full MP3 checksum');ready.push({file:t.file,bytes});
 }
 assert.deepEqual(readdirSync(sourceDir).filter(v=>v.endsWith('.b64')).sort(),[...parts].sort(),'unexpected or missing parts');
 for(const [name,meta] of full){if(!packed.has(name)){const b=read(outputDir,name,TRACK_LIMIT);assert.equal(b.length,meta.bytes);assert.equal(sha(b),meta.sha256,'direct MP3 checksum');}else if(requireOutput||existsSync(join(outputDir,name))){const b=read(outputDir,name,TRACK_LIMIT);assert.equal(b.length,meta.bytes);assert.equal(sha(b),meta.sha256,'existing packed output differs');}}
 assert(readdirSync(outputDir).filter(n=>n.endsWith('.mp3')).every(n=>files.has(n)),'unlisted music');
 if(!verifyOnly){mkdirSync(outputDir,{recursive:true});for(const t of ready){const tmp=join(outputDir,'.'+t.file+'.'+process.pid+'.tmp');try{writeFileSync(tmp,t.bytes,{flag:'wx'});renameSync(tmp,join(outputDir,t.file));}finally{rmSync(tmp,{force:true})}}}
 return {tracks:full.size,packed:packed.size,parts:parts.size,verified:true};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const sourceDir=resolve(process.argv[2]??'artifact-sources/nelson-tuduri-music'),outputDir=resolve(process.argv[3]??'dist/game/audio/nelson-tuduri');console.log(JSON.stringify(materializeOriginalMusic({sourceDir,outputDir,verifyOnly:process.argv.includes('--verify-only'),requireOutput:process.argv.includes('--verify-only')}),null,2))}
