import test from 'node:test';
import assert from 'node:assert/strict';
import {attachJoystick} from '../public/game/city-joystick.mjs';
function fixture(){
 const handlers={},held=new Set(),styles={},classes=new Set();let allowed=true,prevented=0;
 const base={querySelector(){return {style:{setProperty(k,v){styles[k]=v}},getBoundingClientRect(){return {width:40}}}},getBoundingClientRect(){return {left:0,top:0,width:120,height:120}},
  classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)},addEventListener(k,v){handlers[k]=v},
  setPointerCapture:id=>held.add(id),hasPointerCapture:id=>held.has(id),releasePointerCapture:id=>held.delete(id)};
 const stick=attachJoystick(base,()=>allowed);
 return {base,stick,styles,classes,held,prevented:()=>prevented,allow:v=>{allowed=v},emit:(k,opts={})=>handlers[k]({pointerId:1,button:0,buttons:1,pointerType:'touch',clientX:60,clientY:60,preventDefault(){prevented++},...opts})};
}
test('dead zone, proportional diagonal, bounded displacement and independent second touch',()=>{
 const f=fixture();f.emit('pointerdown');assert.equal(f.prevented(),1);assert.equal(f.stick.x,0);f.emit('pointermove',{clientX:63});assert.equal(f.stick.x,0);
 f.emit('pointermove',{clientX:96,clientY:96});assert(Math.abs(Math.hypot(f.stick.x,f.stick.z)-1)<1e-10);
 f.emit('pointerdown',{pointerId:2,clientX:0});assert.equal(f.prevented(),1,'ignored second pointer must not prevent default');f.emit('pointercancel',{pointerId:2});assert.equal(f.held.size,1);assert(f.stick.x>0);
 f.emit('pointerup');assert.equal(f.stick.x,0);assert.equal(f.stick.z,0);assert.equal(f.styles['--joystick-x'],'0px');assert.equal(f.held.size,0);
});
test('pause, lost capture, cancellation and reset cannot leave movement active',()=>{
 const f=fixture();for(const kind of ['pointercancel','lostpointercapture','pointerup']){f.emit('pointerdown',{clientX:100});assert(f.stick.x>0);f.emit(kind);assert.equal(f.stick.x,0);assert(!f.classes.has('joystick-active'));}
 f.emit('pointerdown',{clientX:100});f.allow(false);f.emit('pointermove',{clientX:100});assert.equal(f.stick.x,0);f.emit('pointerdown',{clientX:100});assert.equal(f.stick.x,0);
 f.allow(true);f.emit('pointerdown',{clientX:100});f.stick.reset();assert.equal(f.stick.x,0);
});
test('failed capture, invalid coordinates, native release race and released mouse fail closed',()=>{
 const f=fixture(),capture=f.base.setPointerCapture;f.base.setPointerCapture=()=>{throw Error('capture lost')};f.emit('pointerdown',{clientX:100});assert.equal(f.stick.x,0);
 f.base.setPointerCapture=capture;f.emit('pointerdown',{clientX:100});f.emit('pointermove',{clientX:NaN});assert.equal(f.stick.x,0);
 f.emit('pointerdown',{pointerType:'mouse',clientX:100});f.emit('pointermove',{pointerType:'mouse',buttons:0,clientX:100});assert.equal(f.stick.x,0);
 f.emit('pointerdown',{clientX:100});f.base.releasePointerCapture=()=>{throw Error('capture disappeared')};assert.doesNotThrow(()=>f.stick.reset());assert.equal(f.stick.x,0);
});
