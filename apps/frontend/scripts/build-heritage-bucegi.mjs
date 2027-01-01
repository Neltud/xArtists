// Repository post-build step for the exact verified standalone mission.
// Fail before emitting a different bundle, even if a dependency drifts.
import {build} from 'esbuild';
import {resolve,dirname,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const base=resolve(root,'public/game/heritage/bucegi');
const expected='7447021384ea4c8e00baf9d295e91c6d0c9aa2d0768eadb5d4eb498f069f8976';
const manifest=JSON.parse(await readFile(resolve(root,'scripts/heritage-bucegi-source-manifest.json'),'utf8'));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
if(manifest.bundleSHA256!==expected||manifest.sourceFiles?.length!==32||new Set(manifest.sourceFiles.map(v=>v.file)).size!==32)throw Error('Bucegi exact manifest invalid');
let generated=0;
for(const item of manifest.sourceFiles){
 if(item.generated){if(item.file!=='mission.bundle.mjs'||item.sha256!==expected)throw Error('Bucegi generated receipt invalid');generated++;continue}
 const path=resolve(base,item.file);if(!path.startsWith(base+sep)||sha(await readFile(path))!==item.sha256)throw Error('Bucegi verified source changed: '+item.file);
}
if(generated!==1)throw Error('Bucegi generated file receipt absent');
if(manifest.dependencyFiles?.length!==1||manifest.dependencyFiles[0].file!=='public/game/city-locale.mjs'||sha(await readFile(resolve(root,manifest.dependencyFiles[0].file)))!==manifest.dependencyFiles[0].sha256)throw Error('Bucegi exact shared locale dependency changed');
const {BUCEGI_PUBLIC_ALLOWLIST,BUCEGI_RELEASE_RECEIPT}=await import(pathToFileURL(resolve(root,'public/game/heritage/world-atlas/bucegi-release-proof.mjs')));
const {bucegiLaunchURL}=await import(pathToFileURL(resolve(root,'public/game/heritage/world-atlas/bucegi-portal.mjs')));
if(BUCEGI_PUBLIC_ALLOWLIST.length!==1||BUCEGI_PUBLIC_ALLOWLIST[0]!=='bucegi'||BUCEGI_RELEASE_RECEIPT.bundleSHA256!==expected||BUCEGI_RELEASE_RECEIPT.sourceManifestSHA256!==sha(await readFile(resolve(root,'scripts/heritage-bucegi-source-manifest.json')))||bucegiLaunchURL()!=='../bucegi/?mode=story')throw Error('Bucegi route receipt invalid');
const out=resolve(root,'dist/game/heritage/bucegi/mission.bundle.mjs');
const result=await build({entryPoints:[resolve(base,'mission.mjs')],outfile:out,bundle:true,minify:true,format:'esm',platform:'browser',legalComments:'eof',write:false});
if(result.outputFiles.length!==1||sha(result.outputFiles[0].contents)!==expected)throw Error('Bucegi generated bundle does not match exact tested artifact; release blocked');
await mkdir(dirname(out),{recursive:true});await writeFile(out,result.outputFiles[0].contents);
console.log('Bucegi exact generated bundle SHA256',expected);
