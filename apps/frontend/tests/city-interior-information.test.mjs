import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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
 // The public liquidity panel retains the sourced observation; the Exchange
 // panel is deliberately independent of the same observation.
 assert.match(streetInformationText(interiorInformationContent(panel('liquidity'),data,now)),/12,34 USD.*TRO \/ MEX \/ HTM · indisponibles.*pas en temps réel/);
 const exchange=panel('trading'),content=interiorInformationContent(exchange,data,now);
 assert.equal(exchange.street,'exchange');
 assert.match(streetInformationText(content),/xARTISTS EXCHANGE.*Routes en recherche.*Swap \/ pont \/ prêt distincts.*Aucune transaction disponible/);
 assert.doesNotMatch(streetInformationText(content),/12,34|USD|TRO \/ MEX/);
 assert.deepEqual(interiorInformationContent(exchange,{},now+STREET_PRICE_MAX_AGE+1000),content);
 assert.match(streetInformationText(interiorInformationContent(panel('wallet'),data,now+STREET_PRICE_MAX_AGE+10)),/EGLD · indisponible.*Relevé expiré/);
 assert.match(streetInformationText(interiorInformationContent(panel('daily'),data,now)),/Aucune édition vérifiée publiée/);
 assert.match(streetInformationText(interiorInformationContent(panel('lia'),data,now)),/Journal fixture.*xOrus DAILY/);
 assert.match(streetInformationText(interiorInformationContent(panel('museum'),data,now)),/Catalogue indisponible/);
});

test('Exchange education is independent of the paper desk, wallets and NFT marketplace',()=>{
 const src=readFileSync(new URL('../src/pages/TradingPage.tsx',import.meta.url),'utf8');
 const start=src.indexOf('id="xa-exchange-overview"'),end=src.indexOf('aria-labelledby="xa-paper-desk-title"');
 assert(start>=0&&end>start,'separate exchange and existing paper desk');
 const educational=src.slice(start,end),desk=src.slice(end);
 assert.match(src,/>xArtists Exchange</);
 assert.match(educational,/RECHERCHE · lecture seule · aucune transaction disponible/);
 assert.match(educational,/Route : non vérifiée · cotation indisponible/);
 for(const id of ['swap','bridge','lending'])assert.match(educational,new RegExp('data-exchange-operation="'+id+'"'));
 assert.match(educational,/Réseau, identifiant complet, émetteur \/ contrat et décimales/);
 assert.match(educational,/frais par actif ; aucune conversion implicite/);
 assert.match(educational,/mode atomique|Mode atomique/);
 assert.match(educational,/Marketplace NFT · service distinct/);
 assert.doesNotMatch(educational,/<(?:form|input|button)\b|onClick=|requestOpenConnect|fetch\(|sendTransaction|signTransaction/);
 assert.match(desk,/Desk xOrus \/ LIA · paper uniquement/);assert.match(desk,/onClick=\{requestOpenConnect\}/);
 const target=moduleTarget(buildings,'trading'),market=moduleTarget(buildings,'market');
 assert.equal(target.classic,'/finance/trading/?view=page');assert.equal(target.immersive,'/finance/trading/?view=immersive');
 assert.equal(market.classic,'/explore/market/?view=page');assert.notEqual(target.id,market.id);
 assert.match(moduleGuidance(buildings,'trading',MODULE_PURPOSE).limit,/aucune cotation d’échange, signature ni opération active/);
});
