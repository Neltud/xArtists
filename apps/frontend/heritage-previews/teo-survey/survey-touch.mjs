// One deliberate physical touch may activate on pointerup when Chromium
// suppresses its compatibility click following an orbit drag. Mouse, keyboard,
// and assistive native clicks remain independent. No synthetic events.
export const TAP_TRAVEL_PX=8;
const WINDOW_MS=1000;
const isTouch=e=>e?.isTrusted===true&&e.pointerType==='touch'&&Number.isFinite(e.pointerId);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const coords=e=>({x:e.clientX,y:e.clientY});
const finite=p=>Number.isFinite(p.x)&&Number.isFinite(p.y);
export function createTouchActivation({hit,now=()=>performance.now()}){
 const active=new Map(),recent=new Map();
 function endRecord(record,point,accepted){if(record?.button&&finite(point))recent.set(record.button,{id:record.id,x:point.x,y:point.y,t:now(),accepted});}
 function cancelAll(){for(const r of active.values())r.valid=false;}
 function down(e,button){if(!isTouch(e))return;const p=coords(e),other=active.size>0;if(other)cancelAll();const valid=!other&&e.isPrimary!==false&&button&&!button.disabled&&finite(p)&&hit(button,p);active.set(e.pointerId,{id:e.pointerId,button:button||null,x:p.x,y:p.y,last:p,valid:!!valid});}
 function move(e){if(!isTouch(e))return;const r=active.get(e.pointerId);if(!r)return;const p=coords(e);if(!finite(p)||distance(r,p)>TAP_TRAVEL_PX)r.valid=false;r.last=p;}
 function up(e){if(!isTouch(e))return null;const r=active.get(e.pointerId);if(!r)return null;const p=coords(e),accepted=r.valid&&active.size===1&&e.isPrimary!==false&&!r.button?.disabled&&finite(p)&&distance(r,p)<=TAP_TRAVEL_PX&&hit(r.button,p);active.delete(e.pointerId);endRecord(r,p,accepted);return accepted?r.button:null;}
 function cancel(e){if(!isTouch(e))return;const r=active.get(e.pointerId);if(!r)return;r.valid=false;active.delete(e.pointerId);endRecord(r,r.last,false);}
 function click(e,button){if(e?.isTrusted!==true||button.disabled)return false;
  // Keyboard/assistive click detail 0 and mouse are preserved even immediately
  // after a touch; only a matching compatibility touch click is suppressed.
  if(e.detail===0)return true;
  const touch=e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents===true;if(!touch)return true;
  const r=recent.get(button),p=coords(e);if(!r||!finite(p)||now()-r.t<0||now()-r.t>WINDOW_MS||distance(r,p)>TAP_TRAVEL_PX)return true;
  const hasId=Number.isFinite(e.pointerId)&&e.pointerId>=0;if(hasId&&e.pointerId!==r.id)return true;
  recent.delete(button);return false;
 }
 return{down,move,up,cancel,cancelAll,click};
}
export function attachSurveyControls(actions,{document:doc=document,window:win=window}={}){
 const byButton=new Map(actions),state=createTouchActivation({hit:(b,p)=>!!b&&b.contains(doc.elementFromPoint(p.x,p.y))});
 const buttonAt=e=>{const b=e.target?.closest?.('button');return byButton.has(b)?b:null};
 const onDown=e=>state.down(e,buttonAt(e)),onMove=e=>state.move(e),onUp=e=>{const b=state.up(e);if(b){const fn=byButton.get(b);if(fn)fn();}},onCancel=e=>state.cancel(e),onGesture=()=>state.cancelAll();
 doc.addEventListener('pointerdown',onDown,true);doc.addEventListener('pointermove',onMove,true);doc.addEventListener('pointerup',onUp,true);doc.addEventListener('pointercancel',onCancel,true);doc.addEventListener('lostpointercapture',onCancel,true);doc.addEventListener('scroll',onGesture,true);win.addEventListener('blur',onGesture);doc.addEventListener('visibilitychange',onGesture);
 const clicks=[];for(const[b,fn]of byButton){const run=e=>{if(state.click(e,b))fn()};b.addEventListener('click',run);clicks.push([b,run]);}
 return()=>{doc.removeEventListener('pointerdown',onDown,true);doc.removeEventListener('pointermove',onMove,true);doc.removeEventListener('pointerup',onUp,true);doc.removeEventListener('pointercancel',onCancel,true);doc.removeEventListener('lostpointercapture',onCancel,true);doc.removeEventListener('scroll',onGesture,true);win.removeEventListener('blur',onGesture);doc.removeEventListener('visibilitychange',onGesture);for(const[b,f]of clicks)b.removeEventListener('click',f);};
}
