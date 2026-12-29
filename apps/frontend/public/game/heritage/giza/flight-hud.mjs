/** DOM-only, native input. No camera, no progress, no persistence. */
export function mountFlightHUD({document:doc,tr,onStart,onExit,onPulse}){
 const get=id=>doc.getElementById(id),root=get('flight-hud'),panel=get('panel'),mobile=get('mobileControls'),label=get('flight-label'),height=get('flight-height'),kind=get('flight-kind'),exit=get('flight-exit'),up=get('flight-up'),down=get('flight-down'),launch=[get('flight-harness'),get('flight-drone')];
 let mode=null,held=0,activePointer=null,previous=null,savedInert=null;
 function reset(){held=0;activePointer=null;for(const b of [up,down])b.setAttribute('aria-pressed','false')}
 function syncTitle(s){const name=s.mode==='harness'?'Harnais volant virtuel':'Drone caméra virtuel';label.textContent=tr(name);kind.textContent=tr(s.mode==='harness'?'Vue subjective':'Avatar au point de départ');height.textContent=Math.round(s.heightAGL)+' '+tr('m au-dessus du relief')}
 function enter(s){if(mode)return;mode=s.mode;previous=doc.activeElement;savedInert=[panel.inert,mobile.inert];panel.inert=true;mobile.inert=true;doc.body.classList.add('virtual-flight');root.hidden=false;syncTitle(s);exit.focus({preventScroll:true})}
 function leave(){if(!mode)return;reset();mode=null;root.hidden=true;doc.body.classList.remove('virtual-flight');panel.inert=panel.hidden||savedInert[0];mobile.inert=savedInert[1];const target=previous?.isConnected&&!previous.closest('[hidden]')?previous:get('compact-menu-toggle');if(target&&!target.closest('[hidden]'))target.focus({preventScroll:true});else get('walk').focus({preventScroll:true})}
 launch.forEach((b,i)=>b.addEventListener('click',e=>{if(e.isTrusted&&!mode)onStart(i?'drone':'harness')}));
 exit.addEventListener('click',e=>{if(e.isTrusted&&mode)onExit()});
 for(const [b,d] of [[up,1],[down,-1]]){
  b.addEventListener('pointerdown',e=>{if(!e.isTrusted||!mode||activePointer!==null||e.button!==0)return;e.preventDefault();activePointer=e.pointerId;held=d;b.setPointerCapture(e.pointerId);b.setAttribute('aria-pressed','true')});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,e=>{if(e.pointerId===activePointer)reset()});
  b.addEventListener('click',e=>{if(e.isTrusted&&mode&&e.detail===0)onPulse(d)});
 }
 return Object.freeze({enter,leave,reset,get vertical(){return held},update(s){if(mode)syncTitle(s)}});
}
