// Display-only projection of already-earned local game XP. No wallet, financial balance,
// transfer, asset issuance or second progress store.
const stationKey=/^(?:[a-z0-9-]+(?::(?:wing|upper))?|museum:(?:modern|cabinet)):[0-2]$/;
export function culturalActivityLedger(progress,ids){
 const allowed=new Set(Array.isArray(ids)?ids.filter(x=>typeof x==='string'):[]);
 function filtered(items,check){return new Set(Array.isArray(items)?items.filter(x=>typeof x==='string'&&check(x)):[]);}
 const visited=filtered(progress?.visited,x=>allowed.has(x));
 const solved=filtered(progress?.solved,x=>visited.has(x));
 const inspected=filtered(progress?.inspected,x=>stationKey.test(x)&&visited.has(x.split(':')[0]));
 const rows=[{kind:'visit',count:visited.size,points:visited.size*10},
  {kind:'mission',count:solved.size,points:solved.size*100},
  {kind:'discovery',count:inspected.size,points:inspected.size*5}];
 return {scope:'local_game_only',unit:'XP',transferable:false,valueInMoney:null,
  rows,total:rows.reduce((sum,row)=>sum+row.points,0)};
}

const absent=(reason)=>({status:'unavailable',reason,token:null});
const verifiedId=/^ARTX-[0-9a-f]{6}$/;
const ownerId=/^erd1[023456789acdefghjklmnpqrstuvwxyz]{58}$/;
function projectProof(raw){
 try{
  const u=new URL(raw);
  if(u.protocol!=='https:'||u.port||u.username||u.password)return false;
  return u.hostname==='xartists.art'||u.hostname==='www.xartists.art'||
   (u.hostname==='github.com'&&/^\/Neltud\/xArtists\//.test(u.pathname));
 }catch{return false;}
}

// No project identifier/startup request is configured. An operator must first review
// and pin identity and current issuer from a primary, project-controlled artifact.
export async function readProjectArtxMetadata({enabled=false,approvedIdentity=null,fetchImpl=fetch}={}){
 if(enabled!==true)return absent('off');
 const {identifier,owner,provenanceUrl}=approvedIdentity??{};
 if(typeof identifier!=='string'||!verifiedId.test(identifier)||identifier==='ARTX-aca3ea'||
  typeof owner!=='string'||!ownerId.test(owner)||typeof provenanceUrl!=='string'||!projectProof(provenanceUrl))
  return absent('unverified_project_identity');
 try{
  const res=await fetchImpl('https://api.multiversx.com/tokens/'+identifier,{redirect:'error',signal:AbortSignal.timeout(3500)});
  if(!res.ok||!res.body)throw Error('response');
  const reader=res.body.getReader(), chunks=[];let total=0;
  try{
   for(;;){const {done,value}=await reader.read();if(done)break;
    total+=value.byteLength;if(total>16384)throw Error('body limit');chunks.push(value);
   }
  }finally{await reader.cancel();reader.releaseLock()}
  const bytes=new Uint8Array(total);let at=0;for(const c of chunks){bytes.set(c,at);at+=c.length}
  const tok=JSON.parse(new TextDecoder().decode(bytes));
  if(tok.identifier!==identifier||tok.owner!==owner||(tok.ticker!=='ARTX'&&tok.ticker!==identifier)||tok.type!=='FungibleESDT'||
     !Number.isInteger(tok.decimals)||tok.decimals<0||tok.decimals>18)return absent('issuer_or_identity_mismatch');
  return {status:'verified_read_only',token:{identifier,owner,decimals:tok.decimals,provenanceUrl}};
 }catch{return absent('metadata_unavailable');}
}

// Demonstration on this device only: hash-linked snapshots detect accidental
// edits to stored rows; they do not prove consensus, issuer identity or ownership.
const genesis='0'.repeat(64),limit=64,hex=/^[a-f0-9]{64}$/;
function blockPayload(block){return JSON.stringify([block.height,block.previous,block.points,block.recordedAt]);}
async function digestBlock(block,cryptoApi=globalThis.crypto){
 const bytes=await cryptoApi.subtle.digest('SHA-256',new TextEncoder().encode(blockPayload(block)));
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function inspectLocalBlocks(blocks,cryptoApi=globalThis.crypto){
 if(!Array.isArray(blocks)||blocks.length>limit)return {ok:false,blocks:[]};
 let previous=genesis;
 try{
  for(const [i,b] of blocks.entries()){
   if(!b||b.height!==i+1||b.previous!==previous||!hex.test(b.digest)||!Number.isSafeInteger(b.points)||b.points<0||b.points>100_000||
    !Number.isSafeInteger(b.recordedAt)||b.recordedAt<0||await digestBlock(b,cryptoApi)!==b.digest)return {ok:false,blocks:[]};
   previous=b.digest;
  }
  return {ok:true,blocks};
 }catch{return {ok:false,blocks:[]};}
}
export async function addLocalActivityBlock(blocks,points,now=Date.now(),cryptoApi=globalThis.crypto){
 const state=await inspectLocalBlocks(blocks,cryptoApi);if(!state.ok)return state;
 if(!Number.isSafeInteger(points)||points<0||points>100_000||!Number.isSafeInteger(now)||now<0)return {ok:false,blocks:[]};
 if((blocks.at(-1)?.points??0)===points||blocks.length===limit)return {...state,full:blocks.length===limit};
 const block={height:blocks.length+1,previous:blocks.at(-1)?.digest??genesis,points,recordedAt:now};
 try{return {ok:true,blocks:[...blocks,{...block,digest:await digestBlock(block,cryptoApi)}]};}
 catch{return {ok:false,blocks:[]};}
}
