import test from 'node:test';import assert from'node:assert/strict';import{readFileSync as read}from'node:fs';import{runInNewContext}from'node:vm';import{Window}from'happy-dom';import{mountMobileControls,toolsOpen}from'../public/game/city-mobile-controls.mjs';
const html=read(new URL('../public/game/index.html',import.meta.url),'utf8'),source=read(new URL('../public/game/city.mjs',import.meta.url),'utf8');
// city.mjs is a browser entry point with WebGL boot side effects, not a pure
// importable module. Use its exact handler block in a VM, as the existing
// city-hud-visible-controls tests do, while importing actual mobile controls.
const handlerStart=source.indexOf('function openSecretPathDialog(){'),declaration=source.indexOf('let secretPathClosePending=false;');
const start=declaration>=0&&declaration<handlerStart?declaration:handlerStart,end=source.indexOf('for(const site of civicLandmarks)',handlerStart);assert(handlerStart>=0&&end>start);
function fixture(){const w=new Window({url:'http://localhost/game/',settings:{disableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,disableCSSFileLoading:true,disableIframePageLoading:true}}),d=w.document,p=new w.DOMParser().parseFromString(html,'text/html');for(const id of ['city-play','city-directory','secretPathDialog','secretPathFade','antibesRoute','antibesPromenadeRoute','secretPathRoute'])if(!d.getElementById(id)){const node=p.querySelector('#'+id);if(node)d.body.append(d.importNode(node,true));}const q=id=>d.getElementById(id);return{w,d,q,primary:d.querySelector('.play-primary')}}
test('native close click synchronizes real controls immediately and queued close cannot cancel fresh input; other pauses preserved',async()=>{
 const{w,d,q,primary}=fixture();let ready=true,other=false,cancels=0,clears=0;const dialog=q('secretPathDialog'),enter=q('enter');enter.disabled=false;const controls=mountMobileControls({document:d,window:w,available:()=>ready,paused:()=>dialog.open||other||!q('city-directory').hidden||toolsOpen(d),cancel(){cancels++},locale:()=>'fr'});
 const ctx={$:q,clear(){clears++},last:1,mobileControls:controls,gl:true,program:true,secretPathSession:{open:10,date:'2027-01-02'},SECRET_PATH_SEGMENTS:10,secretPathCartelNear:()=>true,secretPathSite:{yaw:1.571},player:{x:-256,z:-96.1},reducedFX:true,yaw:0,lookElevation:1,overview:true,wideView:true};const open=runInNewContext(source.slice(start,end)+'\nopenSecretPathDialog',ctx);
 // Happy DOM's close event may use different timing; deliberately delay a
 // native-event dispatch to simulate spec-queued close after user action.
 const delayed=[];dialog.close=()=>{dialog.open=false;delayed.push(()=>dialog.dispatchEvent(new w.Event('close')))};
 const close=()=>{open();controls.syncInputState();assert(primary.inert);q('secretPathContinue').click();assert(!dialog.open)};
 try{close();assert(!primary.inert);assert.equal(d.activeElement,enter);assert.equal(ctx.last,0);assert.equal(ctx.yaw,1.571);assert.equal(ctx.lookElevation,null);assert.equal(ctx.overview,false);assert.equal(ctx.wideView,false);assert.equal(clears,2);
  const c=cancels;delayed.shift()();assert.equal(clears,2);assert.equal(cancels,c,'late native close must not reset fresh user input');
  open();controls.syncInputState();other=true;q('secretPathClose').click();assert(primary.inert);assert.equal(clears,4);delayed.shift()();assert.equal(clears,4);other=false;controls.syncInputState();assert(!primary.inert);
  const drawer=q('cityHudTools');drawer.open=true;open();controls.syncInputState();q('secretPathClose').click();assert(primary.inert);assert(drawer.open);delayed.shift()();drawer.open=false;controls.syncInputState();assert(!primary.inert);
  open();controls.syncInputState();q('city-directory').hidden=false;q('secretPathClose').click();assert(primary.inert);assert(!q('city-directory').hidden);delayed.shift()();q('city-directory').hidden=true;controls.syncInputState();assert(!primary.inert);
  open();controls.syncInputState();dialog.close();assert(primary.inert);delayed.shift()();assert(!primary.inert,'ordinary native/programmatic close event fallback');
  open();controls.syncInputState();const event=new w.Event('cancel',{cancelable:true});dialog.dispatchEvent(event);assert(event.defaultPrevented);assert(!dialog.open);assert(!primary.inert);delayed.shift()();
  ready=false;open();controls.syncInputState();q('secretPathClose').click();assert(primary.inert);delayed.shift()();
 }finally{controls.dispose();await w.happyDOM.close()}
});
test('real tick changes inert synchronously without waiting for layout RAF and preserves independent drawer',async()=>{
 const{w,d,q,primary}=fixture();let paused=true;const c=mountMobileControls({document:d,window:w,available:()=>true,paused:()=>paused||toolsOpen(d),cancel(){},locale:()=>'fr'});
 try{assert(primary.inert);paused=false;c.tick(false);assert(!primary.inert,'first unpaused tick restores input immediately');q('cityHudTools').open=true;c.tick(true);assert(primary.inert);paused=false;c.tick(false);assert(primary.inert,'independent drawer still blocks');q('cityHudTools').open=false;c.tick(false);assert(!primary.inert)}finally{c.dispose();await w.happyDOM.close()}
});
