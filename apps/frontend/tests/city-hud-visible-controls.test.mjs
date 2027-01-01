import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {mountMobileControls,toolsOpen} from '../public/game/city-mobile-controls.mjs';
import {mountCityGps} from '../public/game/city-gps.mjs';
import {createModuleHost} from '../public/game/module-host.mjs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8');
test('genuine status, notebook and conditional artwork nodes remain outside the closed compact drawer; real opt-in restores native controls',async()=>{
 const w=new Window({url:'http://localhost/game/',settings:{disableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,disableCSSFileLoading:true,disableIframePageLoading:true}}),d=w.document;
 try{const parsed=new w.DOMParser().parseFromString(html,'text/html');d.body.append(d.importNode(parsed.querySelector('#city-play'),true),d.importNode(parsed.querySelector('#city-directory'),true));
  const q=id=>d.getElementById(id),status=q('renderStatus'),menu=q('menuToggle'),art=q('artWallButton'),near=q('near'),leave=q('leaveBuilding'),map=q('miniMapPanel'),info=q('placeInfo'),settings=d.querySelector('.play-more'),gps=d.createElement('section');gps.id='cityGps';d.querySelector('.navigation-hud').after(gps);
  let ready=true,clicks=0,cancels=0;menu.addEventListener('click',()=>clicks++);
  const controls=mountMobileControls({document:d,window:w,available:()=>ready,paused:()=>toolsOpen(d),cancel(){cancels++},locale:()=>'en'});
  const sync=async()=>{controls.sync();await new Promise(r=>setTimeout(r,60))};
  try{const drawer=q('cityHudTools'),summary=q('cityHudToolsSummary'),extra=q('cityHudExtraActions');
   assert.equal(drawer.open,false);assert.equal(extra.getAttribute('aria-pressed'),'false');assert.equal(status.parentElement.className,'navigation-hud');assert(!drawer.contains(status));assert(!drawer.contains(menu));assert(!drawer.contains(art));assert.equal(art.hidden,true,'native artwork gate remains closed');
   for(const node of [map,info,gps,near,leave,settings])assert(drawer.contains(node));
   menu.click();assert.equal(clicks,1);menu.focus();assert.equal(d.activeElement,menu);
   summary.click();assert(drawer.open);extra.click();await sync();assert.equal(extra.getAttribute('aria-pressed'),'true');summary.click();await sync();assert.equal(drawer.open,false);assert(q('city-play').classList.contains('expanded-native-actions'));
   assert.equal(map.parentElement.className,'stage');assert.equal(info.parentElement.className,'stage');assert.equal(near.parentElement.className,'bar');assert.equal(leave.parentElement.className,'play-core');assert(settings.parentElement.classList.contains('play-dock'));assert(!drawer.contains(gps));assert.equal(status.parentElement.className,'navigation-hud');assert.equal(art.hidden,true);
   const beforeCancel=cancels;settings.open=true;settings.dispatchEvent(new w.Event('toggle',{bubbles:false}));assert(toolsOpen(d));assert(d.querySelector('.play-primary').inert,'native detail toggle makes input inert synchronously');assert.equal(cancels,beforeCancel+1);settings.open=false;settings.dispatchEvent(new w.Event('toggle',{bubbles:false}));assert(!toolsOpen(d));assert(!d.querySelector('.play-primary').inert,'native close restores input synchronously');await sync();
   summary.click();extra.click();await sync();summary.click();await sync();assert.equal(extra.getAttribute('aria-pressed'),'false');assert(!q('city-play').classList.contains('expanded-native-actions'));for(const node of [map,info,gps,near,leave,settings])assert(drawer.contains(node));
   ready=false;await sync();assert(d.querySelector('.play-primary').inert);assert(!drawer.contains(status));assert(!drawer.contains(menu));
   for(const id of ['renderStatus','menuToggle','artWallButton','near','leaveBuilding','miniMapPanel','placeInfo','cityGps'])assert.equal(d.querySelectorAll('#'+id).length,1,id);
  }finally{controls.dispose()}
  assert.equal(status.parentElement.className,'hud-context');assert.equal(map.parentElement.className,'stage');assert.equal(q('cityHudTools'),null);
 }finally{await w.happyDOM.close()}
});

test('expanded desktop shares the actual GPS node with the camera row without losing actions, compact and embed restore it',async()=>{
 const w=new Window({url:'http://localhost/game/',settings:{disableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,disableCSSFileLoading:true,disableIframePageLoading:true}}),d=w.document;
 try{const parsed=new w.DOMParser().parseFromString(html,'text/html');d.body.append(d.importNode(parsed.querySelector('#city-play'),true),d.importNode(parsed.querySelector('#city-directory'),true));
  let desktop=true;w.matchMedia=query=>({matches:query==='(pointer:fine) and (min-width:701px) and (min-height:750px)'?desktop:false,addEventListener(){},removeEventListener(){}});
  const q=id=>d.getElementById(id),nav=d.querySelector('.navigation-hud'),play=q('city-play'),sample={lang:'fr',live:true,visible:true,paused:false,scope:'street',player:{x:0,z:0},mission:{done:0,total:48}};
  const widget=mountCityGps({doc:d,nav,panel:q('miniMapPanel'),canvas:q('miniMap'),label:q('miniMapLabel'),snapshot:()=>sample});widget.update(sample);const gps=q('cityGps'),button=q('cityGpsMapToggle');let clicks=0;button.addEventListener('click',()=>clicks++);
  const controls=mountMobileControls({document:d,window:w,available:()=>true,paused:()=>toolsOpen(d),cancel(){},locale:()=>'fr'});const sync=async()=>{controls.sync();await new Promise(r=>setTimeout(r,60))};
  try{const drawer=q('cityHudTools'),summary=q('cityHudToolsSummary'),extra=q('cityHudExtraActions');assert(drawer.contains(gps));summary.click();extra.click();await sync();summary.click();await sync();assert.equal(gps.parentElement,nav);assert.equal(q('cityGpsMapToggle'),button);assert.equal(button.getAttribute('aria-controls'),'miniMap');button.click();assert.equal(clicks,1);assert.equal(button.getAttribute('aria-pressed'),'true');assert.equal(q('miniMapPanel').dataset.gpsMapHidden,'false');assert.equal(d.querySelectorAll('#cityGps').length,1);button.focus();assert.equal(d.activeElement,button);
   desktop=false;await sync();assert.equal(gps.parentElement,play);assert.equal(gps.previousElementSibling,nav);assert.equal(d.activeElement,button);assert(!toolsOpen(d));button.click();assert.equal(clicks,2);assert.equal(button.getAttribute('aria-pressed'),'false');assert.equal(q('miniMapPanel').dataset.gpsMapHidden,'true');
   desktop=true;d.documentElement.classList.add('page-embed');await sync();assert.equal(gps.parentElement,play);assert.equal(d.activeElement,button);d.documentElement.classList.remove('page-embed');await sync();assert.equal(gps.parentElement,nav);assert.equal(d.activeElement,button);assert(!toolsOpen(d),'moving focused GPS into header must not open modal tools');assert(!d.querySelector('.play-primary').inert);
   summary.click();extra.click();await sync();summary.click();await sync();assert(drawer.contains(gps));assert.equal(q('cityGpsMapToggle'),button);summary.click();await sync();assert(toolsOpen(d));assert(d.querySelector('.play-primary').inert);button.click();assert.equal(clicks,3);assert.equal(button.getAttribute('aria-pressed'),'true');summary.click();await sync();assert(!toolsOpen(d));assert(!d.querySelector('.play-primary').inert);
  }finally{controls.dispose()}
  assert.equal(gps.parentElement,play);assert.equal(gps.previousElementSibling,nav);assert.equal(d.querySelectorAll('#cityGps').length,1);
 }finally{await w.happyDOM.close()}
});


test('real module host close synchronizes authoritative gameplay inert before focusing the original street launcher',async()=>{
 const w=new Window({url:'http://localhost/game/',settings:{disableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,disableCSSFileLoading:true,disableIframePageLoading:true}}),d=w.document;
 try{const parsed=new w.DOMParser().parseFromString(html,'text/html');for(const id of ['city-play','city-directory','serviceDialog'])if(!d.getElementById(id))d.body.append(d.importNode(parsed.querySelector('#'+id),true));
  const q=id=>d.getElementById(id),primary=d.querySelector('.play-primary'),enter=q('enter');enter.disabled=false;let host=null,otherPaused=false,ready=true,cancels=0;const controls=mountMobileControls({document:d,window:w,available:()=>ready,paused:()=>!!host?.active||otherPaused||toolsOpen(d),cancel(){cancels++},locale:()=>'fr'});
  const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),start=source.indexOf('const moduleHost=createModuleHost({'),end=source.indexOf('function openCityCommerce(',start);assert(start>=0&&end>start);
  const ctx={$:q,gameLocale:{target:t=>t},createModuleHost,clear(){},saveCheckpoint(){},last:1,syncLocalDraft(){},open(){},setDrawer(value){q('city-directory').hidden=!value},mobileControls:controls};host=runInNewContext(source.slice(start,end)+'\nmoduleHost',ctx);const traces=[],nativeFocus=enter.focus.bind(enter);enter.focus=(...args)=>{traces.push({active:host.active,inert:primary.inert,otherPaused});return nativeFocus(...args)};
  try{const target={id:'city-architecture',title:'Atelier local',classic:'about:blank',immersive:'about:blank',restore:{trigger:'enter',drawer:false}};assert(host.open(target));controls.syncInputState();assert(host.active&&primary.inert);assert.equal(d.activeElement,q('serviceClose'));q('serviceClose').click();await Promise.resolve();assert.equal(host.active,false);assert.equal(q('serviceFrame').getAttribute('src'),null);assert.deepEqual(traces.at(-1),{active:false,inert:false,otherPaused:false});assert.equal(d.activeElement,enter);assert.equal(primary.inert,false);
   // A concurrent independent pause is still authoritative. The native inert
   // flag may not be cleared solely because this particular module closed.
   assert(host.open(target));controls.syncInputState();otherPaused=true;q('serviceClose').click();await Promise.resolve();assert.equal(host.active,false);assert.deepEqual(traces.at(-1),{active:false,inert:true,otherPaused:true});assert.equal(primary.inert,true);
   otherPaused=false;controls.syncInputState();assert.equal(primary.inert,false);ready=false;controls.syncInputState();assert.equal(primary.inert,true);assert(cancels>=2);
  }finally{controls.dispose()}
 }finally{await w.happyDOM.close()}
});


test('real projected terminal close restores original launcher synchronously while respecting an independent pause',async()=>{
 const w=new Window({url:'http://localhost/game/',settings:{disableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,disableCSSFileLoading:true,disableIframePageLoading:true}}),d=w.document;
 try{const parsed=new w.DOMParser().parseFromString(html,'text/html');for(const id of ['city-play','city-directory'])d.body.append(d.importNode(parsed.querySelector('#'+id),true));
  const q=id=>d.getElementById(id),primary=d.querySelector('.play-primary'),enter=q('enter');enter.disabled=false;let ctx={screenActive:false},otherPaused=false,ready=true,cancels=0,clears=0,updates=0;const controls=mountMobileControls({document:d,window:w,available:()=>ready,paused:()=>ctx.screenActive||otherPaused||toolsOpen(d),cancel(){cancels++},locale:()=>'fr'});
  const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),start=source.indexOf('function closeWorldScreen(){'),end=source.indexOf('function launchWorldScreen(){',start);assert(start>=0&&end>start);
  Object.assign(ctx,{$:q,document:d,screenActive:false,screenExpanded:false,last:1,clear(){clears++},updateHud(){updates++},mobileControls:controls});const close=runInNewContext(source.slice(start,end)+'\ncloseWorldScreen',ctx),traces=[],nativeFocus=enter.focus.bind(enter);enter.focus=(...args)=>{traces.push({active:ctx.screenActive,inert:primary.inert,otherPaused,src:q('screenLive').getAttribute('src'),last:ctx.last,updates});return nativeFocus(...args)};q('screenClose').onclick=close;
  const openProjected=()=>{ctx.screenActive=true;ctx.screenExpanded=true;ctx.last=1;d.querySelector('.controls').inert=true;d.querySelector('.panel').inert=true;q('worldScreen').hidden=false;q('worldScreen').classList.add('expanded');q('screenWelcome').hidden=true;q('screenLive').hidden=false;q('screenLive').setAttribute('src','about:blank');q('screenToolbar').hidden=false;controls.syncInputState();assert(primary.inert);q('screenClose').focus();};
  try{openProjected();assert.equal(d.activeElement,q('screenClose'));q('screenClose').click();assert.equal(ctx.screenActive,false);assert.equal(ctx.screenExpanded,false);assert.equal(q('worldScreen').classList.contains('expanded'),false);assert.equal(q('screenLive').hidden,true);assert.equal(q('screenWelcome').hidden,false);assert.equal(q('screenToolbar').hidden,true);assert.equal(q('screenLive').getAttribute('src'),null);assert.deepEqual(traces.at(-1),{active:false,inert:false,otherPaused:false,src:null,last:0,updates:1});assert.equal(d.activeElement,enter);assert.equal(primary.inert,false);assert.equal(clears,1);
   openProjected();otherPaused=true;q('screenClose').click();assert.equal(ctx.screenActive,false);assert.deepEqual(traces.at(-1),{active:false,inert:true,otherPaused:true,src:null,last:0,updates:2});assert(primary.inert);assert.equal(clears,2);
   otherPaused=false;controls.syncInputState();assert(!primary.inert);ready=false;controls.syncInputState();assert(primary.inert);assert(cancels>=2);
  }finally{controls.dispose()}
 }finally{await w.happyDOM.close()}
});

test('native inspection closure updates authoritative nested movement pause before restoring launcher focus',async()=>{
 const w=new Window({url:'http://localhost/game/',settings:{disableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,disableCSSFileLoading:true,disableIframePageLoading:true}}),d=w.document;
 try{const parsed=new w.DOMParser().parseFromString(html,'text/html');for(const id of ['city-play','city-directory'])d.body.append(d.importNode(parsed.querySelector('#'+id),true));
  const q=id=>d.getElementById(id),primary=d.querySelector('.play-primary'),enter=q('enter');let ctx={inspection:null},otherPaused=false,ready=true,clears=0,updates=0;const controls=mountMobileControls({document:d,window:w,available:()=>ready,paused:()=>!!ctx.inspection||otherPaused||!q('city-directory').hidden||toolsOpen(d),cancel(){},locale:()=>'fr'});
  const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),start=source.indexOf('function closeInspection(focus=true){'),end=source.indexOf('function adjustInspectionZoom(',start);assert(start>=0&&end>start);
  Object.assign(ctx,{$:q,document:d,gl:null,inspectionBuffer:null,inspectionBounds:null,inspectionZoom:1,last:1,refreshActivityInspection(){},clear(){clears++},updateHud(){updates++;enter.disabled=false},setDrawer(value){q('city-directory').hidden=!value},mobileControls:controls});const close=runInNewContext(source.slice(start,end)+'\ncloseInspection',ctx),traces=[],nativeFocus=enter.focus.bind(enter);enter.focus=(...args)=>{traces.push({inspection:ctx.inspection,inert:primary.inert,parentInert:d.querySelector('.controls').inert,disabled:enter.disabled,otherPaused,updates});return nativeFocus(...args)};q('inspectionClose').onclick=()=>close();
  const openNative=()=>{ctx.inspection={wave:true,fromTour:false};ctx.last=1;q('inspectionPanel').hidden=false;d.querySelector('.controls').inert=true;d.querySelector('.panel').inert=true;enter.disabled=true;controls.syncInputState();assert(primary.inert);q('inspectionClose').focus();};
  try{openNative();assert.equal(d.activeElement,q('inspectionClose'));q('inspectionClose').click();assert.equal(ctx.inspection,null);assert.equal(q('inspectionPanel').hidden,true);assert.equal(ctx.last,0);assert.equal(clears,1);assert.deepEqual(traces.at(-1),{inspection:null,inert:false,parentInert:false,disabled:false,otherPaused:false,updates:1});assert.equal(d.activeElement,enter);assert.equal(primary.inert,false);
   openNative();otherPaused=true;q('inspectionClose').click();assert.equal(ctx.inspection,null);assert.deepEqual(traces.at(-1),{inspection:null,inert:true,parentInert:false,disabled:false,otherPaused:true,updates:2});assert(primary.inert);assert.equal(clears,2);
   otherPaused=false;controls.syncInputState();assert(!primary.inert);openNative();const focuses=traces.length;close(false);assert.equal(traces.length,focuses,'non-focus closure must not move focus');assert.equal(ctx.inspection,null);controls.syncInputState();assert(!primary.inert);
   ready=false;controls.syncInputState();assert(primary.inert);
  }finally{controls.dispose()}
 }finally{await w.happyDOM.close()}
});
