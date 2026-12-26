// The direct guest game is a separate document from the React app. Register
// the same first-party service worker, not a second cache or an automatic reload.
export function registerGameWorker({win,doc,nav,moduleUrl}){
 if(!win||!doc||!nav?.serviceWorker||win.top!==win||!win.isSecureContext)return false;
 const url=new URL('../service-worker.js',moduleUrl);
 if(url.origin!==win.location.origin)return false;
 const register=()=>{
  void nav.serviceWorker.register(url.href,{updateViaCache:'none'}).then(reg=>{
   void reg.update().catch(()=>{});
   doc.addEventListener('visibilitychange',()=>{if(doc.visibilityState==='visible')void reg.update().catch(()=>{});});
  }).catch(()=>{});
 };
 if(doc.readyState==='complete')register();
 else win.addEventListener('load',register,{once:true});
 return true;
}
if(typeof window!=='undefined')registerGameWorker({win:window,doc:document,nav:navigator,moduleUrl:import.meta.url});
