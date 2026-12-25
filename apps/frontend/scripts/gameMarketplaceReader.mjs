import {readFileSync} from 'node:fs'
import ts from 'typescript'
// Both the React marketplace and the 3D display consume the exact same source.
// No duplicated contract verification logic or wallet module in the game.
export function gameMarketplaceReader(){
 const source=new URL('../src/lib/verifiedMarketplaceBuy.mjs',import.meta.url)
 const content=()=>readFileSync(source,'utf8')
 const libraryContent=()=>readFileSync(new URL('../src/lib/libraryEditorial.mjs',import.meta.url),'utf8')
 const dailyContent=()=>readFileSync(new URL('../src/lib/dailyArchive.mjs',import.meta.url),'utf8')
 const purposeContent=()=>ts.transpileModule(readFileSync(new URL('../src/experience/modulePurpose.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ES2020,target:ts.ScriptTarget.ES2020}}).outputText
 return {name:'xartists-game-marketplace-reader',configureServer(server){
  server.middlewares.use('/game/verified-marketplace.mjs',(_req,res)=>{res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(content())})
  server.middlewares.use('/game/verified-library-editorial.mjs',(_req,res)=>{res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(libraryContent())})
  server.middlewares.use('/game/verified-daily-archive.mjs',(_req,res)=>{res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(dailyContent())})
  server.middlewares.use('/game/verified-module-purpose.mjs',(_req,res)=>{res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(purposeContent())})
 },generateBundle(){this.emitFile({type:'asset',fileName:'game/verified-marketplace.mjs',source:content()});this.emitFile({type:'asset',fileName:'game/verified-library-editorial.mjs',source:libraryContent()});this.emitFile({type:'asset',fileName:'game/verified-daily-archive.mjs',source:dailyContent()});this.emitFile({type:'asset',fileName:'game/verified-module-purpose.mjs',source:purposeContent()})}}
}
