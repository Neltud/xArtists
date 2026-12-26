import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {REELS,ROWS,DEMO_SCENES,REEL_DEMOS,initialReelDemoState,readReelDemoState,reelGrid,demoScene,nextReelDemo,currentReelDemo,pointsForDemo,reelDemoFrame,demoRules,demoResultText} from '../public/game/slot-reel-demo.mjs';
import {paintCasinoDemoScreen} from '../public/game/casino-room-renderer.mjs';
test('each cabinet has five immutable actual strips and valid visible five-symbol paylines',()=>{
 assert.equal(REELS,5);assert.equal(ROWS,3);assert.equal(Object.keys(REEL_DEMOS).length,3);
 for(const m of Object.values(REEL_DEMOS)){
  assert.equal(m.strips.length,5);assert(Object.isFrozen(m.strips)&&Object.isFrozen(m.lines));
  for(const strip of m.strips){assert(Object.isFrozen(strip));assert.equal(strip.length,5);assert.equal(new Set(strip).size,5);assert.deepEqual([...strip].sort(),[...m.symbols].sort())}
  for(const l of m.lines){assert.equal(l.cells.length,5);assert.deepEqual(l.cells.map(j=>j%5),[0,1,2,3,4]);assert(l.cells.every(j=>j>=0&&j<15))}
 }
});
test('authored deterministic sequence illustrates zero, identified lines and only the fixed bonus condition',()=>{
 for(const id of Object.keys(REEL_DEMOS)){
  const scenes=Array.from({length:DEMO_SCENES},(_,i)=>demoScene(id,i));
  assert.equal(scenes[0].winningLines.length,0);assert.deepEqual(scenes[1].winningLines.map(l=>l.name),['Milieu']);
  assert.deepEqual(scenes[2].winningLines.map(l=>l.name),[id==='lune-argent'?'V':id==='atelier-neon'?'Bas':'Milieu']);
  assert.deepEqual(scenes[3].winningLines.map(l=>l.name),['Milieu']);
  assert.deepEqual(scenes.map(s=>s.bonus),[false,false,false,true]);
  assert(scenes[3].grid.slice(5,10).every(s=>s===REEL_DEMOS[id].bonusSymbol));
  for(const scene of scenes){
   assert.deepEqual(scene.grid,reelGrid(id,scene.stops));
   for(let c=0;c<5;c++){const strip=REEL_DEMOS[id].strips[c],n=scene.stops[c];assert.deepEqual([scene.grid[c],scene.grid[5+c],scene.grid[10+c]],[strip[(n+4)%5],strip[n],strip[(n+1)%5]])}
   assert.equal(scene.points,scene.winningLines.length);
  }
  assert.match(demoRules(id),/un point de lecture/);
 }
});
test('finite local progression is replayable, no point debit/stake, no purchasing, malformed state resets',()=>{
 const initial=initialReelDemoState();let state=initial;
 for(const id of Object.keys(REEL_DEMOS)){
  assert.equal(currentReelDemo(id,state).preview,true);
  for(let i=0;i<DEMO_SCENES;i++){
   const before=pointsForDemo(state),a=nextReelDemo(id,state),b=nextReelDemo(id,state);assert.deepEqual(a,b);assert.equal(a.totalPoints,before+a.points);assert(a.totalPoints>=before);state=a.state;
   assert.equal(a.complete,i===DEMO_SCENES-1);
  }
  assert.equal(nextReelDemo(id,state),null);assert(currentReelDemo(id,state).bonus);
 }
 assert.equal(pointsForDemo(state),9);assert.deepEqual(initial,initialReelDemoState());
 assert.deepEqual(readReelDemoState(JSON.stringify({...state,points:9999,credits:9999})),state);
 for(const raw of ['null','bad','{"turns":{"primordial":999}}','{"turns":{"primordial":5,"lune-argent":0,"atelier-neon":0}}'])assert.deepEqual(readReelDemoState(raw),initialReelDemoState());
 assert.throws(()=>nextReelDemo('constructor',state),RangeError);assert.throws(()=>reelGrid('primordial',[0,0,0,0,5]),RangeError);
 assert.match(demoResultText({...demoScene('primordial',3),complete:true}),/aucun gain/);
});
test('reel animation never changes result, locks each revealed strip and supports immediate full reveal',()=>{
 for(const id of Object.keys(REEL_DEMOS))for(let i=0;i<DEMO_SCENES;i++){
  const result=demoScene(id,i);
  for(let r=0;r<=REELS;r++){
   const frame=reelDemoFrame(result,r,r);assert.equal(frame.length,15);
   for(let c=0;c<r;c++)for(let row=0;row<3;row++)assert.equal(frame[row*5+c],result.grid[row*5+c]);
  }
  assert.deepEqual(reelDemoFrame(result,5,999),result.grid);
 }
});
test('actual physical texture exposes every supplied reel symbol, rules and explicit noncash bonus without inventing results',()=>{
 const names=[],g={fillRect(){},strokeRect(){},fillText(s){names.push(s)},save(){},restore(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){},rect(){},arc(){},fill(){}};
 const scene=demoScene('lune-argent',3);paintCasinoDemoScreen(g,REEL_DEMOS['lune-argent'],'#abcdef',{...scene,progress:'Exemple 4/4'});
 for(const s of scene.grid)assert(names.includes(s));
 assert(names.includes('ILLUSTRATION BONUS · AUCUN GAIN'));assert(names.includes('EXEMPLES FIXES · POINTS FICTIFS SANS VALEUR'));assert(names.includes('Exemple 4/4'));
});
test('both actual UI entrypoints remain local, no network/real stake controls or RNG override',()=>{
 for(const file of ['casino.html','casino-room.html']){
  const html=readFileSync(new URL('../public/game/'+file,import.meta.url),'utf8');
  assert.match(html,/connect-src 'none'/);assert.match(html,/points fictifs|points de lecture fictifs/i);assert(!/EGLD|walletconnect|déposer [0-9]/i.test(html));
 }
 for(const file of ['casino.mjs','casino-room.mjs']){
  const src=readFileSync(new URL('../public/game/'+file,import.meta.url),'utf8');
  assert(src.includes('nextReelDemo'));assert(!/Math\.random|spinMachine\(|sendTransaction\(|fetch\(/.test(src));
 }
});
