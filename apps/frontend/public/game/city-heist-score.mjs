// One explicitly authorized, source-only edit of Nelson Tuduri's own Elixir.
// No generative/other audio, provider or autoplay fallback. The deployed
// same-origin file is verified before playback, without loosening game CSP.
export const HEIST_SCORE=Object.freeze({path:'./audio/nelson-tuduri/elixir-cinematic.mp3',bytes:1777954,sha256:'dfbe460538db13fce74460a1b086b0ddaeeabe3697a5887b6f47372161d3cff3'});
export async function verifyHeistScore(bytes,subtle=globalThis.crypto?.subtle){
 if(!(bytes instanceof Uint8Array)||bytes.length!==HEIST_SCORE.bytes||!subtle)return false;
 const digest=new Uint8Array(await subtle.digest('SHA-256',bytes));
 return Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')===HEIST_SCORE.sha256;
}
export async function openHeistScore({fetcher=globalThis.fetch,location=globalThis.location,signal,subtle=globalThis.crypto?.subtle,AudioClass=globalThis.Audio}={}){
 if(!location||!subtle||typeof fetcher!=='function'||typeof AudioClass!=='function')return null;
 const url=new URL(HEIST_SCORE.path,location.href);if(url.origin!==location.origin)return null;
 let reader;
 try{
  const response=await fetcher(url.href,{redirect:'error',credentials:'same-origin',cache:'force-cache',signal});
  if(!response.ok||!response.body)return null;
  const length=response.headers?.get('content-length');if(length!==null&&length!==undefined&&Number(length)!==HEIST_SCORE.bytes)return null;
  reader=response.body.getReader();const bytes=new Uint8Array(HEIST_SCORE.bytes);let offset=0;
  while(true){const {done,value}=await reader.read();if(done)break;if(offset+value.length>bytes.length){await reader.cancel();return null}bytes.set(value,offset);offset+=value.length}
  if(offset!==bytes.length||!(await verifyHeistScore(bytes,subtle)))return null;
  const audio=new AudioClass();audio.preload='auto';audio.src=url.href;audio.loop=false;audio.volume=.85;
  let disposed=false;
  return {audio,dispose(){if(disposed)return;disposed=true;audio.pause();audio.removeAttribute('src');audio.load()}};
 }catch{return null}finally{try{reader?.releaseLock()}catch{}}
}
