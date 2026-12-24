import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {exportStudioPrivateDraft,importStudioPrivateDraft,STUDIO_PRIVATE_DRAFT_MAX_BYTES} from '../src/lib/studioPrivateDraft.mjs'

const original=new File([new Uint8Array([0x89,0x50,0x4e,0x47,0,1,2,255])],'Création.png',{type:'image/png'})
const meta={title:'Œuvre · lumière',description:'Détails et matière\nNon publiée',rights:'cc-by'}
const decode=async blob=>new Uint8Array(await blob.arrayBuffer())
const alterHeader=async(blob,modify)=>{
 const bytes=await decode(blob)
 const oldLength=new DataView(bytes.buffer).getUint32(8)
 const header=JSON.parse(new TextDecoder().decode(bytes.slice(12,12+oldLength)))
 modify(header)
 const next=new TextEncoder().encode(JSON.stringify(header))
 const prefix=bytes.slice(0,12)
 new DataView(prefix.buffer).setUint32(8,next.length)
 return new Blob([prefix,next,bytes.slice(12+oldLength)])
}

test('portable draft restores exact selected bytes and text without any CID or publication status',async()=>{
 const blob=await exportStudioPrivateDraft(original,meta)
 assert.equal(blob.type,'application/octet-stream')
 const restored=await importStudioPrivateDraft(blob)
 assert.deepEqual({title:restored.title,description:restored.description,rights:restored.rights},meta)
 assert.equal(restored.file.name,original.name)
 assert.equal(restored.file.type,original.type)
 assert.deepEqual(await decode(restored.file),await decode(original))
 const text=await blob.text()
 assert.doesNotMatch(text,/ipfs:\/\/|metadataUri|minted|pin_verified/)
})
test('restoration rejects altered bytes, unknown fields, wrong MIME and unsafe filenames',async()=>{
 const draft=await exportStudioPrivateDraft(original,meta)
 const altered=await decode(draft);altered[altered.length-1]^=1
 for(const candidate of [new Blob([altered]),await alterHeader(draft,x=>x.cid='fake'),await alterHeader(draft,x=>x.media.mime='text/html'),await alterHeader(draft,x=>x.media.filename='../hidden.png'),draft.slice(0,draft.size-1),new Blob(['not a draft'])]){
  await assert.rejects(importStudioPrivateDraft(candidate),/studio_private_draft_invalid/)
 }
})
test('local draft bounds are enforced before digest or manifest parsing',async()=>{
 await assert.rejects(exportStudioPrivateDraft(new File([],'empty.png',{type:'image/png'}),meta),/studio_private_draft_invalid/)
 await assert.rejects(exportStudioPrivateDraft(new File([new Uint8Array(STUDIO_PRIVATE_DRAFT_MAX_BYTES+1)],'large.png',{type:'image/png'}),meta),/studio_private_draft_invalid/)
 await assert.rejects(exportStudioPrivateDraft(original,{...meta,title:'x'.repeat(51)}),/studio_private_draft_invalid/)
 await assert.rejects(exportStudioPrivateDraft(original,{...meta,rights:'fake'}),/studio_private_draft_invalid/)
})
test('visual workspace has explicit local download and restore actions, no new network or mint path',()=>{
 const source=readFileSync(new URL('../src/components/studio/StudioVisualWorkspace.tsx',import.meta.url),'utf8')
 const draftSource=readFileSync(new URL('../src/lib/studioPrivateDraft.mjs',import.meta.url),'utf8')
 assert.match(source,/download="xartists-private\.xartdraft"/)
 assert.match(source,/importStudioPrivateDraft\(file\)/)
 assert.match(source,/studioPrivateDraftNote/)
 assert.doesNotMatch(draftSource,/\bfetch\(|XMLHttpRequest|sendTransaction|pinStudioMetadata/)
})
