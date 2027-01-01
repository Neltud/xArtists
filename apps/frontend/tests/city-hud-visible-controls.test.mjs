import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {mountMobileControls,toolsOpen} from '../public/game/city-mobile-controls.mjs';
import {mountCityGps} from '../public/game/city-gps.mjs';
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
