import {mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {buildCityAsset,decodeCityAsset,cityAssetIds} from '../public/game/city-assets.mjs'
import {buildings} from '../public/game/city-map.mjs'
import {exportSignatureBuilding,signatureBuilding,signatureFamilies} from '../public/game/city-signature.mjs'
import {exportSignatureAvatar,signatureJoints} from '../public/game/city-signature-rig.mjs'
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

// Separate collection preserves the existing five-object asset manifest contract.
const signatureOut=resolve(out,'signature');await mkdir(signatureOut,{recursive:true});const signature=[];
for(const b of buildings){const model=signatureBuilding(b),bytes=exportSignatureBuilding(b),file=b.id+'.glb';await writeFile(resolve(signatureOut,file),bytes);signature.push({id:b.id,file,group:b.group,family:signatureFamilies[b.group],bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),triangles:model.parts.reduce((n,p)=>n+p.i.length/3,0),provenance:'Original xArtists parametric architecture; not a historical reconstruction'})}
const avatar=exportSignatureAvatar();await writeFile(resolve(signatureOut,'avatar.glb'),avatar);
await writeFile(resolve(signatureOut,'manifest.json'),JSON.stringify({schema:1,format:'glTF 2.0 binary',assets:signature,avatar:{file:'avatar.glb',bytes:avatar.length,sha256:createHash('sha256').update(avatar).digest('hex'),joints:signatureJoints.length,clips:['Idle','Walk','Run'],provenance:'Original xArtists stylized geometry and authored animations'}},null,2)+'\n');
console.log('Exported '+signature.length+' Signature architecture models');
