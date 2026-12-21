const api='https://xartists-access-api.onrender.com/v1/public/market-display/';
const mapping=Object.freeze({analytics:'BTC',portfolio:'BTC','tro-crosschain':'ETH',liquidity:'EGLD',command:'EGLD',staking:'EGLD'});
export const cmcBoardAsset=building=>Object.hasOwn(mapping,building?.id)?mapping[building.id]:null;
const allowed=new Set(['BTC','ETH','EGLD']);
export function createCmcBoards({request=fetch,decode=globalThis.createImageBitmap,now=Date.now,visible=()=>!document.hidden}={}){
 const images=new Map(),next=new Map();
 return {
  peek(symbol){
   if(!allowed.has(symbol))return null;
   const data=images.get(symbol);
   if(data&&data.expiresAt<=now()){data.image.close?.();images.delete(symbol);return null;}
   return data||null;
  },
  warm(symbol){
   if(!allowed.has(symbol)||typeof decode!=='function'||!visible()||now()<(next.get(symbol)||0))return;
   const previous=this.peek(symbol);
   if(previous&&previous.expiresAt-now()>120_000)return;
   next.set(symbol,now()+120_000);
   void (async()=>{
    try{
     const r=await request(api+symbol+'.png',{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6500)});
     const stamp=r.headers.get('x-panel-expires'),expiresAt=/^\d{13}$/.test(stamp??'')?Number(stamp):0;
     if(!r.ok||r.headers.get('Content-Type')!=='image/png'||expiresAt<=now()||expiresAt>now()+360_000)throw Error('closed');
     const blob=await r.blob();if(!blob.size||blob.size>200000)throw Error('size');
     const image=await decode(blob);
     if(image.width!==512||image.height!==256||expiresAt<=now()){image.close?.();throw Error('bitmap');}
     images.get(symbol)?.image.close?.();
     images.set(symbol,{image,expiresAt});
    }catch{images.get(symbol)?.image.close?.();images.delete(symbol);}
   })();
  }
 };
}
