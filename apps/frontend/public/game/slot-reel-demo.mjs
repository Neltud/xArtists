// Fixed educational examples of a five-reel mechanism, not a gambling RNG,
// wager, account balance, monetary prize or probability/odds demonstration.
import {MACHINES} from './slot-engine.mjs';
export const REELS=5, ROWS=3, DEMO_SCENES=4;
export const reelDemoKey='culture-city-slot-reels-demo-v2';
const ids=Object.keys(MACHINES),mod=(n,m)=>((n%m)+m)%m;
const orders=[[0,1,2,3,4],[1,3,0,4,2],[4,2,0,3,1],[2,4,1,0,3],[3,0,4,2,1]];
const line=(name,rows)=>Object.freeze({name,cells:Object.freeze(rows.map((r,c)=>r*REELS+c))});
const middle=line('Milieu',[1,1,1,1,1]);
const upper=line('Haut',[0,0,0,0,0]),lower=line('Bas',[2,2,2,2,2]);
const zig=line('V',[0,1,2,1,0]),arch=line('∧',[2,1,0,1,2]);
const themes={primordial:[middle],'lune-argent':[middle,zig,arch],'atelier-neon':[upper,middle,lower]};
export const REEL_DEMOS=Object.freeze(Object.fromEntries(ids.map(id=>{
 const legacy=MACHINES[id];
 return [id,Object.freeze({name:legacy.name,symbols:legacy.symbols,bonusSymbol:legacy.symbols[4],lines:Object.freeze(themes[id]),strips:Object.freeze(orders.map(order=>Object.freeze(order.map(i=>legacy.symbols[i]))))})];
})));
const initialTurns=()=>Object.fromEntries(ids.map(id=>[id,0]));
export const initialReelDemoState=()=>({turns:initialTurns()});
function validId(id){return typeof id==='string'&&Object.hasOwn(REEL_DEMOS,id)}
function validState(s){return !!s&&s.turns&&ids.every(id=>Number.isInteger(s.turns[id])&&s.turns[id]>=0&&s.turns[id]<=DEMO_SCENES)}
export function readReelDemoState(raw){
 try{const parsed=JSON.parse(raw);return validState(parsed)?{turns:Object.fromEntries(ids.map(id=>[id,parsed.turns[id]]))}:initialReelDemoState()}catch{return initialReelDemoState()}
}
export function reelGrid(id,stops){
 if(!validId(id)||!Array.isArray(stops)||stops.length!==REELS||stops.some(n=>!Number.isInteger(n)||n<0||n>=5))throw new RangeError('Position des rouleaux invalide');
 const machine=REEL_DEMOS[id];
 return Array.from({length:REELS*ROWS},(_,i)=>{const c=i%REELS,r=Math.floor(i/REELS),strip=machine.strips[c];return strip[mod(stops[c]+r-1,strip.length)]});
}
function targetStops(id,indices,rows){
 const machine=REEL_DEMOS[id];
 return indices.map((symbol,c)=>mod(machine.strips[c].indexOf(machine.symbols[symbol])-(rows[c]-1),5));
}
export function demoScene(id,index){
 if(!validId(id)||!Number.isInteger(index)||index<0||index>=DEMO_SCENES)throw new RangeError('Exemple inconnu');
 const center=[1,1,1,1,1],machine=REEL_DEMOS[id];
 const examples=[
  {name:'Symboles variés',indices:[0,1,2,3,4],rows:center},
  {name:'Ligne du milieu',indices:[1,1,1,1,1],rows:center},
  id==='lune-argent'?{name:'Ligne en V',indices:[2,2,2,2,2],rows:[0,1,2,1,0]}:id==='atelier-neon'?{name:'Ligne du bas',indices:[2,2,2,2,2],rows:[2,2,2,2,2]}:{name:'Ligne du milieu, autre symbole',indices:[2,2,2,2,2],rows:center},
  {name:'Illustration bonus',indices:[4,4,4,4,4],rows:center}
 ];
 const example=examples[index],stops=targetStops(id,example.indices,example.rows),grid=reelGrid(id,stops);
 const winningLines=machine.lines.filter(l=>l.cells.every(i=>grid[i]===grid[l.cells[0]]));
 const bonus=middle.cells.every(i=>grid[i]===machine.bonusSymbol);
 return {id,index,name:example.name,stops,grid,winningLines,bonus,points:winningLines.length};
}
export function pointsForDemo(state){
 if(!validState(state))throw new RangeError('Progression de démo invalide');
 return ids.reduce((sum,id)=>sum+Array.from({length:state.turns[id]},(_,i)=>demoScene(id,i).points).reduce((a,b)=>a+b,0),0);
}
export function nextReelDemo(id,state){
 if(!validId(id)||!validState(state))throw new RangeError('Démo invalide');
 const index=state.turns[id];if(index>=DEMO_SCENES)return null;
 const result=demoScene(id,index),next={turns:{...state.turns,[id]:index+1}};
 return {...result,state:next,totalPoints:pointsForDemo(next),complete:index+1===DEMO_SCENES};
}
export function currentReelDemo(id,state){
 if(!validId(id)||!validState(state))throw new RangeError('Démo invalide');
 const played=state.turns[id],result=demoScene(id,Math.max(0,played-1));
 return {...result,winningLines:played?result.winningLines:[],bonus:played>0&&result.bonus,preview:played===0,played};
}
// Reveal one actual stopped strip at a time. Remaining strips move through
// their own fixed symbols; no animation can influence the final outcome.
export function reelDemoFrame(result,revealed,tick=0){
 if(!result||!validId(result.id)||!Number.isInteger(revealed)||revealed<0||revealed>REELS||!Number.isInteger(tick))throw new RangeError('Image de démonstration invalide');
 const stops=result.stops.map((n,c)=>c<revealed?n:mod(n+tick+c+1,5));
 return reelGrid(result.id,stops);
}
export function demoRules(id){
 if(!validId(id))return '';
 const m=REEL_DEMOS[id];return 'Lignes actives : '+m.lines.map(l=>l.name).join(' · ')+'. Cinq symboles identiques sur une ligne = un point de lecture. Illustration bonus : cinq '+m.bonusSymbol+' sur la ligne du milieu.';
}
export function demoResultText(result){
 return 'Exemple '+(result.index+1)+'/'+DEMO_SCENES+' · '+result.name+' : '+result.points+' ligne(s) alignée(s), '+result.points+' point(s) de lecture.'+(result.bonus?' Illustration bonus : aucun gain.':'')+(result.complete?' Séquence terminée ; tu peux revoir les exemples.':'');
}
