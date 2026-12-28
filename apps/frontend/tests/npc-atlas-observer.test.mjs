import test from 'node:test';
import assert from 'node:assert/strict';
import {installNpcAtlasObserver} from '../scripts/npc-atlas-observer.mjs';

// Contract fixture for the test observer only. These are synthetic DOM and
// pixel samples, NOT captured gameplay, real screenshots or browser evidence.
function fixture(){
 const globals={window:globalThis.window,document:globalThis.document,MutationObserver:globalThis.MutationObserver,getComputedStyle:globalThis.getComputedStyle};
 const detail={dataset:{},textContent:'',getBoundingClientRect:()=>({x:460,y:520,width:240,height:28}),contains:()=>false};
 const panel={hidden:false,getBoundingClientRect:()=>({x:0,y:300,width:800,height:300})};
 const selector={value:'local-120'},follow={checked:true},people={checked:true},summary={textContent:'Culture City · 48 bâtiments · 57 PNJ observés · simulation locale'};
 let cyan=true,visible=true,captures=0,observer;
 const canvas={width:640,height:180,getBoundingClientRect:()=>({x:4,y:320,width:640,height:180}),
  getContext:()=>({getImageData:()=>({data:new Uint8ClampedArray(Array.from({length:81},()=>cyan?[141,231,255,255]:[0,0,0,255]).flat())})}),
  toDataURL:()=>{captures++;return 'data:image/png;base64,fixture-only';}};
 const ids={cityAtlasDetail:detail,cityAtlasCanvas:canvas,cityAtlasPanel:panel,cityAtlasResident:selector,cityAtlasFollow:follow,cityAtlasPeople:people,cityAtlasSummary:summary};
 globalThis.window={innerWidth:800,innerHeight:650};globalThis.document={getElementById:x=>ids[x],elementFromPoint:()=>visible?detail:null};
 globalThis.getComputedStyle=()=>({display:'block',visibility:'visible',opacity:'1'});
 globalThis.MutationObserver=class{constructor(cb){this.cb=cb;this.connected=false;observer=this;}observe(el,opts){assert.equal(el,detail);assert.deepEqual(opts.attributeFilter,['data-observed-at','data-resident-id']);this.connected=true;}disconnect(){this.connected=false;}};
 function row(at,x,z,moving,trail=3,id='local-120'){
  Object.assign(detail.dataset,{residentId:id,observedAt:String(at),observedX:String(x),observedZ:String(z),observedMoving:String(moving),observedTrailSize:String(trail)});
  detail.textContent='PNJ sélectionné · XA-0153 : X '+x.toFixed(1)+' / Z '+z.toFixed(1)+' · '+(moving?'en déplacement':'immobile');
  if(observer?.connected)observer.cb();
 }
 row(100,-12,11,true);
 installNpcAtlasObserver({id:'local-120',label:'XA-0153'});
 return {proof:window.__npcAtlasObserver.proof,row,selector,follow,people,summary,detail,
  setVisible:v=>visible=v,setCyan:v=>cyan=v,shots:()=>captures,
  close:()=>{window.__npcAtlasObserver?.stop();for(const [k,v] of Object.entries(globals))if(v===undefined)delete globalThis[k];else globalThis[k]=v;}};
}
test('distinct native callbacks accumulate despite driver gaps; snapshot only on complete real-observation groups',()=>{
 const f=fixture();try{
  f.row(400,-12,11.19,true);assert.equal(f.shots(),0);
  f.row(850,-12,11.36,true);assert(f.proof.walkEvidence);assert.equal(f.shots(),1);
  // Same stationary timestamp must not count twice, even if a callback repeats.
  f.row(134027,-12,12.85,false);f.row(134027,-12,12.85,false);
  assert(!f.proof.restEvidence);f.row(147829,-12,12.85,false);assert(!f.proof.restEvidence);
  f.row(157708,-12,12.85,false);
  assert(f.proof.finished);assert.equal(f.proof.samples.length,6);assert.equal(f.proof.restEvidence.observations,3);
  assert(f.proof.restEvidence.last.at-f.proof.restEvidence.first.at>=550);assert.equal(f.proof.restEvidence.displacement,0);
  assert.equal(f.shots(),2);assert.deepEqual(f.proof.captures.map(c=>c.phase),['movement','pause']);
  for(const c of f.proof.captures){assert.deepEqual(c.sample,c.after);assert(c.detailVisibility.visible);assert.equal(c.marker.cyan,81);}
  assert.deepEqual(f.proof.issues,[]);
 }finally{f.close();}
});
test('stale timestamps, displacement beyond .025 and any movement reset the stationary group',()=>{
 const f=fixture();try{
  f.row(400,-12,11.4,true);
  f.row(900,-12,12,false);f.row(1500,-12,12,false);f.row(1500,-12,12,false);
  assert(!f.proof.restEvidence);
  f.row(2100,-12,12.026,false);f.row(2700,-12,12.026,false);assert(!f.proof.restEvidence);
  f.row(3200,-12,12.026,true);f.row(3800,-12,12.026,false);f.row(4400,-12,12.026,false);
  assert(!f.proof.restEvidence);
  f.row(5000,-12,12.026,false);assert.equal(f.proof.restEvidence.observations,3);
  assert.equal(f.proof.restEvidence.first.at,3800);
 }finally{f.close();}
});
test('missing selected detail or non-cyan real-marker readback cannot produce evidence',()=>{
 const f=fixture();try{
  f.setVisible(false);f.row(400,-12,11.4,true);assert(!f.proof.walkEvidence);assert.equal(f.shots(),0);
  f.setVisible(true);f.setCyan(false);f.row(800,-12,11.5,true);assert(!f.proof.walkEvidence);assert.equal(f.shots(),0);
  f.setCyan(true);f.row(1200,-12,11.6,true);assert(f.proof.walkEvidence);assert.equal(f.shots(),1);
  f.setVisible(false);f.row(1800,-12,11.6,false);f.row(2400,-12,11.6,false);f.row(3000,-12,11.6,false);
  assert(!f.proof.restEvidence);assert.equal(f.shots(),1);
 }finally{f.close();}
});
test('loss of selected identity/follow or live simulation is a strict observer error',()=>{
 for(const mode of ['identity','follow','paused']){const f=fixture();try{
  if(mode==='identity')f.selector.value='different';
  if(mode==='follow')f.follow.checked=false;
  if(mode==='paused')f.summary.textContent='simulation en pause';
  f.row(400,-12,11.2,true);
  assert(f.proof.finished);assert.equal(f.proof.issues.length,1);assert(!f.proof.walkEvidence);
 }finally{f.close();}}
});
