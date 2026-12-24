import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {moduleTarget} from '../public/game/module-host.mjs';
import {moduleGuidance} from '../public/game/city-module-guidance.mjs';
import {interiorInformationPanel,interiorInformationContent,addInteriorInformationMount} from '../public/game/city-interior-information.mjs';
import {STREET_PRICE_MAX_AGE,streetInformationText} from '../public/game/city-street-information.mjs';
import {gameMarketplaceReader} from '../scripts/gameMarketplaceReader.mjs';
const emitted=[];
gameMarketplaceReader().generateBundle.call({emitFile:row=>emitted.push(row)});
const source=emitted.find(row=>row.fileName==='game/verified-module-purpose.mjs').source;
const {MODULE_PURPOSE}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const b=id=>buildings.find(b=>b.id===id);
const panel=id=>interiorInformationPanel(b(id),roomFor(b(id)));
const names=['daily','museum','editions','guide','academy','ads','lia','trading','liquidity','wallet','status','collective-gallery'];
test('12 real hall displays avoid central terminal and preserve original side furniture',()=>{
 const actual=buildings.filter(v=>interiorInformationPanel(v,roomFor(v))).map(v=>v.id);
 assert.deepEqual(actual.sort(),names.sort());
 for(const id of names){
  const room=roomFor(b(id)),p=panel(id),r=p.rect;
  assert.ok(Math.abs(r.x)>=3.4,id);
  assert.ok(r.y>=0&&r.y+r.h<=room.height,id);
  assert.ok(Math.abs(r.x)+r.w/2<room.width/2,id);
  assert.ok(Math.abs(r.z)<room.depth/2,id);
  assert.ok(Math.abs(r.z-(room.terminal.z-1.6))>=.45||Math.abs(r.x)-r.w/2>=2.9,id);
  const boxes=[];addInteriorInformationMount({box:(...args)=>boxes.push(args)},b(id),room,x=>x);
  assert.ok(boxes.length<=3,id);
  for(const [x,y,z] of boxes){assert.ok(y>0&&Math.abs(x-r.x)<r.w/2&&Math.abs(z-r.z)<.2,id)}
  assert.equal(interiorInformationPanel(b(id),roomFor(b(id),'upper')),null,id);
 }
});
test('all 48 modules use canonical editorial actions and route targets, including aliases',()=>{
 assert.equal(buildings.length,48);
 for(const item of buildings){
  const guide=moduleGuidance(buildings,item.id,MODULE_PURPOSE),target=moduleTarget(buildings,item.id);
  assert.ok(guide.editorial,item.id);assert.equal(guide.id,target.id);assert.equal(guide.classic,target.classic);
  assert.equal(guide.name,item.name);assert.ok(guide.action.length&&guide.limit.length);
 }
 assert.equal(moduleGuidance(buildings,'unknown',MODULE_PURPOSE),null);
 assert.equal(moduleGuidance(buildings,'daily',{}).editorial,false);
});
test('data keeps source, status, stale cutoff and DAILY identities separate',()=>{
 const now=Date.now(),data={egld:{price:12.34,at:now},archive:{empty:true},daily:{title:'Journal fixture',at:now}};
 assert.match(streetInformationText(interiorInformationContent(panel('trading'),data,now)),/12,34 USD.*TRO \/ MEX \/ HTM · indisponibles.*pas en temps réel/);
 assert.match(streetInformationText(interiorInformationContent(panel('wallet'),data,now+STREET_PRICE_MAX_AGE+10)),/EGLD · indisponible.*Relevé expiré/);
 assert.match(streetInformationText(interiorInformationContent(panel('daily'),data,now)),/Aucune édition vérifiée publiée/);
 assert.match(streetInformationText(interiorInformationContent(panel('lia'),data,now)),/Journal fixture.*xOrus DAILY/);
 assert.match(streetInformationText(interiorInformationContent(panel('museum'),data,now)),/Catalogue indisponible/);
});
