import test from 'node:test';import assert from 'node:assert/strict';import {gunzipSync} from 'node:zlib';
import {decodeGenesisPack,genesisPose} from '../public/game/city-genesis-npc.mjs';
import {braiseFootAt,braiseGaitPose,BRAISE_GAIT} from '../public/game/city-braise-gait.mjs';
import {sampleHeistWalk} from '../public/game/city-heist-story.mjs';
import pack64 from '../public/game/art/genesis-npc/xa-0037.mjs';
const bytes=gunzipSync(Buffer.from(pack64,'base64')),pack=decodeGenesisPack(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),37);
const p=(d,total=6)=>braiseGaitPose({distance:d,speed:.6,total},genesisPose(pack.clips.Idle_Loop,0),genesisPose(pack.clips.Walk_Loop,d/BRAISE_GAIT.cycleMetres));
function skinPoint(v,i,m){const o=28*i,d=new DataView(v.buffer,v.byteOffset,v.byteLength),x=d.getInt16(o,true)/8192,y=d.getInt16(o+2,true)/8192,z=d.getInt16(o+4,true)/8192,vOut=[0,0,0];for(let k=0;k<4;k++){const a=v[o+18+k]*16,w=v[o+22+k]/255;if(!w)continue;for(let j=0;j<3;j++)vOut[j]+=(m[a+j]*x+m[a+4+j]*y+m[a+8+j]*z+m[a+12+j])*w;}return vOut}
test('distance-synchronised whole sole support and safe start/stop',()=>{
 for(const side of [-1,1]){let last=null,count=0;
 for(let d=.3;d<5.7;d+=.004){const f=braiseFootAt(d,side,.6,6);if(last?.planted&&f.planted){assert(Math.abs(d+f.z-last.worldZ)<1e-8);count++}last={...f,worldZ:d+f.z}}
 assert(count>500);assert.equal(braiseFootAt(0,side,0,6).blend,0);assert.equal(braiseFootAt(6,side,0,6).blend,0);}
});
test('actual XA-0037 shoes have narrower stance, do not slide or sink during plant',()=>{
 for(const lod of Object.values(pack.lods)){
 const v=lod.vertex,sole=[16,19].map(j=>{const sel=[];for(let i=0;i<v.length/28;i++){const o=i*28,d=new DataView(v.buffer,v.byteOffset+o,28),y=d.getInt16(2,true)/8192;if(y<.03&&v[o+18]===j&&v[o+22]===255)sel.push(i)}return sel});
 assert(sole.every(s=>s.length>10));let last=null,worst=0,n=0,minY=Infinity,maxReach=0;
 for(let d=.30;d<5.7;d+=.012){const pose=p(d);let all=sole.map(s=>s.map(i=>skinPoint(v,i,pose.matrices)));minY=Math.min(minY,...all.flat().map(q=>q[1]));maxReach=Math.max(maxReach,...pose.errors);
 const centres=all.map(s=>s.reduce((a,b)=>a+b[0],0)/s.length);assert(centres[1]-centres[0]>.18&&centres[1]-centres[0]<.26);
 if(last)for(let k=0;k<2;k++)if(pose.feet[k].planted&&last.feet[k].planted){for(let j=0;j<all[k].length;j++){const a=all[k][j],b=last.all[k][j];worst=Math.max(worst,Math.hypot(a[0]-b[0],a[2]+d-b[2]-last.d));n++;}}
 last={feet:pose.feet,all,d};
 }
 console.log('actual sole checks',n,'max slip',worst,'min y',minY,'IK max error',maxReach);
 assert(n>1000);assert(worst<.006);assert(minY>-.015);assert(maxReach<.005);
 }
});
test('cinematic path has bounded acceleration ease and exact endpoints',()=>{
 const path=[{x:2,z:5},{x:2,z:-1}];let prior=0;
 for(let i=0;i<=200;i++){const p=sampleHeistWalk(path,i*.05,10);assert(p.walkDistance>=prior);prior=p.walkDistance;assert(p.speed>=0&&p.speed<.7);if(i===0||i===200)assert.equal(p.speed,0);}
 assert.equal(prior,6);assert.equal(sampleHeistWalk(path,10,10).z,-1);
});
