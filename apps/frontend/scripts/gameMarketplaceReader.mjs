import {readFileSync} from 'node:fs'
// Both the React marketplace and the 3D display consume the exact same source.
// No duplicated contract verification logic or wallet module in the game.
export function gameMarketplaceReader(){
 const source=new URL('../src/lib/verifiedMarketplaceBuy.mjs',import.meta.url)
 const content=()=>readFileSync(source,'utf8')
 return {name:'xartists-game-marketplace-reader',configureServer(server){
  server.middlewares.use('/game/verified-marketplace.mjs',(_req,res)=>{res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(content())})
 },generateBundle(){this.emitFile({type:'asset',fileName:'game/verified-marketplace.mjs',source:content()})}}
}
