// Actual IGN data files, authenticated before decoding or changing the terrain.
export const SURVEY_FILES=Object.freeze({
 gavrinis:Object.freeze({path:'gavrinis-terrain.json',bytes:458330,sha256:'598b248e04b55b54da7f9304f63d68d870159a25348b335f9348828defabc671'}),
 locmariaquer:Object.freeze({path:'locmariaquer-monuments-terrain.json',bytes:710626,sha256:'cd1a789352c6c1dac01767d948d9c70d8c0b433f397e0f43a9d63f5865fcbbad'}),
 'locmariaquer-access':Object.freeze({path:'locmariaquer-terrain.json',bytes:709705,sha256:'af05ae3928a3dd18b06d623f7e239f5ca77025e080df57129274a5aa2c235b81'})});
export async function fetchSurvey(id,{base=globalThis.location?.href,fetcher=globalThis.fetch,cryptoImpl=globalThis.crypto}={}){
 if(!Object.hasOwn(SURVEY_FILES,id)||!base||!cryptoImpl?.subtle)throw new Error('Relevé non autorisé');
 const entry=SURVEY_FILES[id],url=new URL(entry.path,base),expected=new URL(base);if(url.origin!==expected.origin)throw Error('Origine non autorisée');
 const res=await fetcher(url.href,{credentials:'same-origin',redirect:'error'});if(!res.ok||!res.body)throw Error('Relevé absent');if(res.url&&res.url!==url.href)throw Error('Source inattendue');
 // HTTP Content-Length is encoded wire size when gzip/br is used; Fetch
 // returns the decoded stream. Bound and authenticate the decoded bytes below.
 const declared=res.headers.get('content-length'),encoding=res.headers.get('content-encoding')?.trim().toLowerCase();if(declared&&(!encoding||encoding==='identity')&&Number(declared)!==entry.bytes)throw Error('Taille inattendue');
 const reader=res.body.getReader(),data=new Uint8Array(entry.bytes);let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(!value||offset+value.length>data.length)throw Error('Relevé trop volumineux');data.set(value,offset);offset+=value.length}}catch(e){await reader.cancel();throw e}finally{reader.releaseLock()}
 if(offset!==data.length)throw Error('Relevé incomplet');const hash=Array.from(new Uint8Array(await cryptoImpl.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');if(hash!==entry.sha256)throw Error('Empreinte du relevé invalide');return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data));
}
