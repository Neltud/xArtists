import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {mountMobileControls,toolsOpen} from '../public/game/city-mobile-controls.mjs';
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
