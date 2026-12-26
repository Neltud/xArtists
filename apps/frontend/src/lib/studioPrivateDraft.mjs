/** Portable, local-only draft. A SHA-256 verifies the selected bytes, not authorship.
 * No URI, pinning, wallet, network, automatic publication or server storage.
 */
export const STUDIO_PRIVATE_DRAFT_MAX_BYTES=30*1024*1024
const MAGIC=new TextEncoder().encode('XADRAFT1')
const MAX_HEADER=16*1024
const SCHEMA='xartists-private-draft/v1'
const RIGHTS=new Set(['all','cc-by','cc-by-nc'])
const keys=['schema','title','description','rights','media']
const mediaKeys=['filename','mime','bytes','sha256']
const invalid=()=>new Error('studio_private_draft_invalid')
const exact=(value,expected)=>value&&typeof value==='object'&&!Array.isArray(value)&&
 Object.keys(value).length===expected.length&&expected.every(k=>Object.hasOwn(value,k))
const validName=name=>typeof name==='string'&&name.length>0&&name.length<=150&&
 !/[\\/\x00-\x1f\x7f]/.test(name)&&name!=='.'&&name!=='..'
const validMime=mime=>typeof mime==='string'&&/^(image|video|audio)\/[a-z0-9][a-z0-9.+-]{0,80}$/i.test(mime)
const validSize=bytes=>Number.isSafeInteger(bytes)&&bytes>0&&bytes<=STUDIO_PRIVATE_DRAFT_MAX_BYTES
const validMeta=meta=>typeof meta?.title==='string'&&meta.title.length<=50&&
 typeof meta.description==='string'&&meta.description.length<=2000&&RIGHTS.has(meta.rights)
const hash=async blob=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('')

export async function exportStudioPrivateDraft(file,meta){
 if(!(file instanceof File)||!validName(file.name)||!validMime(file.type)||!validSize(file.size)||!validMeta(meta))throw invalid()
 const manifest={schema:SCHEMA,title:meta.title,description:meta.description,rights:meta.rights,
  media:{filename:file.name,mime:file.type,bytes:file.size,sha256:await hash(file)}}
 const header=new TextEncoder().encode(JSON.stringify(manifest))
 if(header.byteLength>MAX_HEADER)throw invalid()
 const prefix=new Uint8Array(MAGIC.length+4)
 prefix.set(MAGIC)
 new DataView(prefix.buffer).setUint32(MAGIC.length,header.byteLength)
 return new Blob([prefix,header,file],{type:'application/octet-stream'})
}

export async function importStudioPrivateDraft(blob){
 const prefixSize=MAGIC.length+4
 if(!(blob instanceof Blob)||blob.size<=prefixSize||blob.size>prefixSize+MAX_HEADER+STUDIO_PRIVATE_DRAFT_MAX_BYTES)throw invalid()
 const prefix=new Uint8Array(await blob.slice(0,prefixSize).arrayBuffer())
 if(!MAGIC.every((byte,i)=>prefix[i]===byte))throw invalid()
 const headerLength=new DataView(prefix.buffer).getUint32(MAGIC.length)
 if(headerLength<1||headerLength>MAX_HEADER||prefixSize+headerLength>=blob.size)throw invalid()
 let manifest
 try{manifest=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await blob.slice(prefixSize,prefixSize+headerLength).arrayBuffer()))}catch{throw invalid()}
 if(!exact(manifest,keys)||manifest.schema!==SCHEMA||!validMeta(manifest)||!exact(manifest.media,mediaKeys))throw invalid()
 const {filename,mime,bytes,sha256}=manifest.media
 if(!validName(filename)||!validMime(mime)||!validSize(bytes)||typeof sha256!=='string'||!/^[a-f0-9]{64}$/.test(sha256)||blob.size-prefixSize-headerLength!==bytes)throw invalid()
 const data=blob.slice(prefixSize+headerLength)
 if(await hash(data)!==sha256)throw invalid()
 return {file:new File([data],filename,{type:mime}),title:manifest.title,description:manifest.description,rights:manifest.rights}
}
