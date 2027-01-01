// Independent documentary artifact. Never writes the certified mission directory.
import{build,version}from'esbuild';import{resolve,dirname,sep}from'node:path';import{fileURLToPath}from'node:url';import{readFile,mkdir,writeFile,readdir,stat}from'node:fs/promises';import{createHash}from'node:crypto';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),base=resolve(root,'heritage-previews/sacsay-survey'),out=resolve(root,'dist/game/heritage/sacsay-survey'),sha=b=>createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(await readFile(resolve(root,'scripts/heritage-cnr-survey-manifest.json'),'utf8'));
if(manifest.schema!=='xartists-cnr-survey-documentary/v1'||manifest.route!=='/game/heritage/sacsay-survey/'||manifest.missionCredit!==false||manifest.commerce!==false||version!=='0.21.5'||JSON.parse(await readFile(resolve(root,'node_modules/three/package.json'),'utf8')).version!=='0.170.0')throw Error('Documentary build identity');
const staticFiles=['index.html','survey.css','NOTICE.md','THREE-LICENSE.txt','data/metadata.json','data/elevation-f32le.bin','data/valid-u8.bin'];
const expected=['survey.mjs','survey-model.mjs','survey-touch.mjs','documentary-route.mjs','survey.test.mjs','survey-touch.test.mjs',...staticFiles].sort();
if(manifest.files.map(x=>x.file).sort().join('\n')!==expected.join('\n'))throw Error('Documentary source inventory');
async function walk(dir,prefix=''){let result=[];for(const e of await readdir(dir,{withFileTypes:true})){const rel=prefix+e.name;if(e.isDirectory())result.push(...await walk(resolve(dir,e.name),rel+'/'));else if(e.isFile())result.push(rel);else throw Error('Non-file documentary asset');}return result;}
if((await walk(base)).sort().join('\n')!==expected.join('\n'))throw Error('Documentary source inventory changed');
const emitted=[];for(const f of manifest.files){const buf=await readFile(resolve(base,f.file));if(buf.length!==f.bytes||sha(buf)!==f.sha256)throw Error('Documentary source changed '+f.file);if(staticFiles.includes(f.file))emitted.push([f.file,buf]);}
const result=await build({entryPoints:[resolve(base,'survey.mjs')],outfile:resolve(out,'survey.bundle.mjs'),bundle:true,minify:true,format:'esm',platform:'browser',legalComments:'eof',write:false,external:['../world-atlas/sacsay-portal.mjs']});
if(result.outputFiles.length!==1||result.outputFiles[0].contents.length!==manifest.bundle.bytes||sha(result.outputFiles[0].contents)!==manifest.bundle.sha256)throw Error('Documentary bundle mismatch');
emitted.push(['survey.bundle.mjs',result.outputFiles[0].contents]);const allowed=new Set(emitted.map(x=>x[0]));
try{await stat(resolve(root,'public/game/heritage/sacsay-survey'));throw Error('Documentary route must be generated, not Vite public copy')}catch(e){if(e.code!=='ENOENT')throw e;}
try{for(const existing of await walk(out))if(!allowed.has(existing))throw Error('Unexpected documentary output '+existing)}catch(e){if(e.code!=='ENOENT')throw e;}
for(const [file,b]of emitted){const path=resolve(out,file);if(!path.startsWith(out+sep))throw Error('Documentary output escape');await mkdir(dirname(path),{recursive:true});await writeFile(path,b);}
console.log('Independent CNR documentary artifact',manifest.bundle.sha256,emitted.length,'files; no mission credit or commerce');
