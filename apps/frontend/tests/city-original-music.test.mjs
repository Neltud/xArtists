import test from 'node:test';
import assert from 'node:assert/strict';
import {validateOriginalMusic,originalMusicVenue,createOriginalMusic} from '../public/game/city-original-music.mjs';
const catalog={version:1,credit:'Nelson Tuduri',tracks:[
 {id:'elixir',title:'Elixir',file:'elixir.mp3'},
 {id:'mars-entre',title:'Mars entre',file:'mars-entre.mp3',venues:['radio']},
 {id:'fin-ete',title:'Fin été',file:'fin-ete.mp3',venues:['gallery']},
 {id:'start',title:'Start',file:'start.mp3',venues:['museum','shop']}]};
class FakeAudio extends EventTarget{
 paused=true;currentTime=0;duration=180;playCount=0;pauseCount=0;src='';volume=1;
 play(){this.playCount++;this.paused=false;this.dispatchEvent(new Event('play'));return Promise.resolve()}
 pause(){this.pauseCount++;this.paused=true;this.dispatchEvent(new Event('pause'))}
 removeAttribute(name){if(name==='src')this.src=''}
 load(){}
}
const next=()=>new Promise(r=>setImmediate(r));
test('only strict local manifest tracks within the declared 46 originals',()=>{
 assert.equal(validateOriginalMusic(catalog).length,4);
 assert.equal(validateOriginalMusic({...catalog,credit:'unknown'}).length,0);
 const unsafe=[...catalog.tracks,{id:'remote',title:'Remote',file:'https://example.net/music.mp3'},{id:'parent',title:'Parent',file:'../song.mp3'},{id:'space',title:'Space',file:'bad name.mp3'},{...catalog.tracks[0]}];
 assert.equal(validateOriginalMusic({...catalog,tracks:unsafe}).length,4);
 assert.equal(validateOriginalMusic({...catalog,tracks:Array(47).fill(catalog.tracks[0])}).length,0);
});
test('scopes are car radio, museums, galleries and shops only',()=>{
 assert.equal(originalMusicVenue({driving:true}),'radio');assert.equal(originalMusicVenue({buildingId:'museum'}),'museum');
 assert.equal(originalMusicVenue({buildingId:'collective-gallery'}),'gallery');assert.equal(originalMusicVenue({buildingId:'market'}),'shop');
 assert.equal(originalMusicVenue({buildingId:'unknown',retail:true}),'shop');assert.equal(originalMusicVenue({buildingId:'dao'}),null);
});
test('one opt-in source, contextual pause and resume, navigation, volume, no eager audio',async()=>{
 const players=[],requests=[];
 const controller=createOriginalMusic({request:async (url,options)=>{requests.push([url,options]);return {ok:true,json:async()=>catalog}},createAudio:()=>{const p=new FakeAudio;players.push(p);return p}});
 assert.equal(controller.state().enabled,false);assert.equal(players.length,0);assert.equal(requests.length,0);
 controller.context('radio');await next();assert.equal(requests.length,1);assert.equal(players.length,0);assert.equal(controller.state().tracks.length,2);
 await controller.toggle();assert.equal(players.length,1);assert.equal(players[0].src,'./audio/nelson-tuduri/elixir.mp3');assert.equal(players[0].preload,'none');
 assert.equal(controller.state().playing,true);
 controller.step(1);await next();assert.equal(players[0].src,'./audio/nelson-tuduri/mars-entre.mp3');assert.equal(players.length,1);
 controller.step(-1);await next();assert.equal(controller.state().selected,'elixir');
 controller.setVolume(.6);assert.equal(players[0].volume,.6);
 controller.context('radio',true);assert.equal(players[0].paused,true);
 controller.context('radio',false);await next();assert.equal(players[0].paused,false);
 controller.context(null);assert.equal(players[0].paused,true);assert.equal(players[0].src,'');
 controller.context('museum');await next();assert.equal(players.length,2);assert.equal(controller.state().selected,'elixir');
 assert.equal(players[0].paused,true);assert.equal(players[1].paused,false);
 controller.context('gallery');await next();assert.equal(controller.state().tracks.some(t=>t.id==='mars-entre'),false);
 await controller.toggle();assert.equal(controller.state().wanted,false);controller.context('museum');await next();assert.equal(controller.state().playing,false);
 controller.stop();assert.equal(controller.state().playing,false);
});
test('unavailable media never becomes a valid playing track and no fallback outside catalog',async()=>{
 const p=new FakeAudio;const controller=createOriginalMusic({request:async()=>({ok:true,json:async()=>catalog}),createAudio:()=>p});
 controller.context('radio');await next();await controller.toggle();p.dispatchEvent(new Event('error'));
 assert.equal(controller.state().playing,false);assert.equal(controller.state().wanted,false);assert.equal(controller.state().tracks[0].unavailable,true);
 assert.match(controller.state().error,/indisponible/);assert.equal(controller.select('remote'),false);
});
