import {mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {buildCityAsset,decodeCityAsset,cityAssetIds} from '../public/game/city-assets.mjs'
const out=resolve('dist/game/assets')
await mkdir(out,{recursive:true})
const assets=[]
for(const id of cityAssetIds){
 const bytes=buildCityAsset(id),model=decodeCityAsset(bytes),file=id+'.glb'
 await writeFile(resolve(out,file),bytes)
 assets.push({id,file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),vertices:model.p.length/3,triangles:model.i.length/3,provenance:'Original deterministic xArtists geometry; no imported media'})
}
await writeFile(resolve(out,'manifest.json'),JSON.stringify({schema:1,format:'glTF 2.0 binary',assets},null,2)+'\n')
console.log('Exported '+assets.length+' original GLB assets and integrity manifest to '+out)
