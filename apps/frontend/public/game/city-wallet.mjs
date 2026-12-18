// Read-only game wallet panel. Browser storage is an address hint, not proof of signing authority.
const ADDRESS=/^erd1[a-z0-9]{58}$/;
const METHODS=new Set(['xportal','defi_wallet','web_wallet','wallet_connect','paste_readonly']);
const PROTOCOL='erd1p4zyy5476u5nkw4hprhk6dh63znvksm4ppkxglxqasz2kum0lerqu0crn6';
export function observedWallet(raw){
 if(typeof raw!=='string'||raw.length>2048)return null;
 try{const v=JSON.parse(raw),address=typeof v.address==='string'?v.address.toLowerCase():'';
  return v.connected===true&&METHODS.has(v.method)&&ADDRESS.test(address)&&address!==PROTOCOL?{address,method:v.method}:null;
 }catch{return null}
}
export function formatEgld(atomic){
 if(typeof atomic!=='string'||!/^\d{1,80}$/.test(atomic))throw Error('invalid_balance');
 const n=BigInt(atomic),unit=10n**18n;
 return (n/unit).toLocaleString('fr-FR')+((n%unit)?','+(n%unit).toString().padStart(18,'0').replace(/0+$/,''):'');
}
export async function readGameWallet(address,{request=fetch,signal}={}){
 if(typeof address!=='string'||!ADDRESS.test(address)||address===PROTOCOL)throw Error('invalid_address');
 const response=await request('https://api.multiversx.com/accounts/'+address,{signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
 if(!response.ok)throw Error('wallet_unavailable');
 const data=await response.json();
 if(!data||data.address!==address||typeof data.balance!=='string'||!/^\d{1,80}$/.test(data.balance)||!Number.isSafeInteger(data.nonce)||data.nonce<0)throw Error('invalid_account');
 return {address,balance:formatEgld(data.balance),nonce:data.nonce,shard:Number.isInteger(data.shard)&&data.shard>=0?data.shard:null,readAt:Date.now()};
}
export function bindGameWallet({dialog,button,close,refresh,address,balance,details,status,storage=()=>localStorage.getItem('xartists_wallet'),read=readGameWallet}){
 let generation=0,controller=null;
 const current=()=>{try{return observedWallet(storage())}catch{return null}};
 function invalidate(){generation++;controller?.abort();controller=null;}
 function clear(){address.textContent='—';balance.textContent='—';details.textContent='—';}
 async function load(){
  invalidate();const ticket=generation,w=current();clear();
  refresh.disabled=!w;
  if(!w){status.textContent='Aucune adresse MultiversX enregistrée. Ouvre le wallet pour te connecter.';return;}
  address.textContent=w.address;status.textContent='Lecture publique en cours…';refresh.disabled=true;
  const abort=new AbortController();controller=abort;const timer=setTimeout(()=>abort.abort(),12000);
  try{
   const result=await read(w.address,{signal:abort.signal});
   if(ticket!==generation||!dialog.open||current()?.address!==w.address)return;
   balance.textContent=result.balance+' EGLD';details.textContent='Nonce '+result.nonce+(result.shard===null?'':' · Shard '+result.shard);
   status.textContent='Lecture seule · '+new Date(result.readAt).toLocaleTimeString('fr-FR');
  }catch{if(ticket===generation&&dialog.open){status.textContent='Solde indisponible. Réessaie.';balance.textContent='—'}}
  finally{clearTimeout(timer);if(ticket===generation){refresh.disabled=!current();controller=null}}
 }
 button.addEventListener('click',()=>{if(!dialog.open){dialog.showModal();void load()}});
 close.addEventListener('click',()=>dialog.close());
 refresh.addEventListener('click',()=>{void load()});
 dialog.addEventListener('close',()=>{invalidate();clear();button.focus()});
 // Disconnection/account changes must immediately hide stale data.
 window.addEventListener('storage',e=>{if((e.key===null||e.key==='xartists_wallet')&&dialog.open)void load()});
 window.addEventListener('focus',()=>{if(dialog.open)void load()});
}
