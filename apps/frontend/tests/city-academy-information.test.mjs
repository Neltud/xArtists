import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildings} from '../public/game/city-map.mjs'
import {roomFor} from '../public/game/city-rooms.mjs'
import {parseAcademyCurriculum,academyInformationContent} from '../public/game/city-academy-information.mjs'
import {streetInformationKind,streetInformationPanels,streetInformationContent,streetInformationText,createStreetInformation,drawStreetInformationPanel} from '../public/game/city-street-information.mjs'
import {interiorInformationPanel,interiorInformationContent,addInteriorInformationMount} from '../public/game/city-interior-information.mjs'
const source=JSON.parse(readFileSync(new URL('../public/data/tca/module_01_sfumato.json',import.meta.url),'utf8'))
const now=Date.parse('2026-12-25T10:31:00Z')
const b=id=>buildings.find(x=>x.id===id)
test('actual local curriculum yields only allowlisted educational facts, never access or provider fields',()=>{
 const row=parseAcademyCurriculum(source)
 assert.deepEqual(row,{schema:'academy-display/v1',title:'Module 1 — La science du sfumato',level:'Débutant',minutes:25,objectiveCount:3,steps:4,practice:'silhouette sans contour dur'})
 const text=streetInformationText(academyInformationContent(row))
 assert.match(text,/ACADÉMIE \/ SFUMATO.*Module 1 — La science du sfumato.*Débutant · env\. 25 min.*silhouette sans contour dur/)
 assert.match(text,/3 objectifs · 4 étapes · date non renseignée/)
 assert.doesNotMatch(text,/PULSE|YouTube|https?:|BqQhD2qH8vE|inscri|abonn|acheter|prix|paiement/i)
})
test('unverified or malformed curriculum fails closed and never substitutes the museum feed',()=>{
 for(const bad of [
  null,{}, {...source,schema:'future'}, {...source,id:'other'}, {...source,title:'Annonce de cours'},
  {...source,module_number:2},{...source,level:'expert'},{...source,estimated_minutes:0},
  {...source,estimated_minutes:Infinity},{...source,estimated_minutes:'25'},
  {...source,learning_objectives:[]},{...source,learning_objectives:['a','b','https://invalid.test']},
  {...source,sections:[]},{...source,sections:[, ...source.sections.slice(1)]},{...source,learning_objectives:[, ...source.learning_objectives.slice(1)]},{...source,sections:source.sections.map(s=>({...s,type:'other'}))},
  {...source,sections:[...source.sections.slice(0,3),source.sections[0]]}
 ])assert.equal(parseAcademyCurriculum(bad),null)
 const forged={...parseAcademyCurriculum(source),practice:'Autre contenu'}
 assert.match(streetInformationText(academyInformationContent(forged)),/Programme indisponible/)
 const text=streetInformationText(streetInformationContent('academy',{culture:{title:'Museum fixture',artist:'Artist',year:'1900',at:now}},now))
 assert.match(text,/Programme indisponible/);assert.doesNotMatch(text,/Museum fixture|Met Open Access/)
})
test('Academy exclusively switches its two exterior sign faces and existing hall mount; other buildings unchanged',()=>{
 const academy=b('academy'),room=roomFor(academy,'hall'),row=parseAcademyCurriculum(source)
 assert.equal(streetInformationKind(academy),'academy')
 assert.equal(streetInformationKind(b('museum')),'culture')
 assert.equal(streetInformationKind(b('collective-gallery')),'culture')
 const outside=streetInformationPanels([academy],academy)
 assert.equal(outside.length,2)
 for(const p of outside){assert.equal(p.street,'academy');assert(p.rect.y+p.rect.h<academy.height)}
 const inside=interiorInformationPanel(academy,room)
 assert.equal(inside.street,'academy');assert.equal(inside.mount.kind,'counter')
 const boxes=[];addInteriorInformationMount({box:(...a)=>boxes.push(a)},academy,room,x=>x);assert.equal(boxes.length,3)
 assert.match(streetInformationText(interiorInformationContent(inside,{academy:row},now)),/SFUMATO.*env\. 25 min/)
 assert.equal(interiorInformationPanel(academy,roomFor(academy,'upper')),null)
 const met={title:'Met fixture',artist:'Artist',year:'1900',at:now}
 assert.match(streetInformationText(interiorInformationContent(interiorInformationPanel(b('museum'),roomFor(b('museum'),'hall')),{academy:row,culture:met},now)),/Met fixture/)
})
test('bounded same-origin read absorbs invalid curriculum/network failure, no stale accreditation',async()=>{
 let time=now,calls=[],bad=false
 const feed=createStreetInformation({now:()=>time,archiveValidator:async()=>()=>[],request:async(url,opts)=>{
  calls.push(url);assert.equal(opts.method,'GET');assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error')
  if(url!=='../data/tca/module_01_sfumato.json')return {ok:false}
  return {ok:true,headers:{get:()=>bad?'16001':'100'},text:async()=>JSON.stringify(source)}
 }})
 await feed.refresh();assert.equal(feed.state.academy.minutes,25);assert.equal(calls.filter(s=>s.includes('/tca/')).length,1)
 await feed.refresh();assert.equal(calls.length,5)
 time+=60001;bad=true;await feed.refresh();assert.equal(feed.state.academy,null)
 assert.match(streetInformationText(streetInformationContent('academy',feed.state,time)),/Programme indisponible/)
})
test('real screen renderer receives curriculum and explicit unknown publication date',()=>{
 const drawn=[],ctx={save(){},restore(){},fillRect(){},strokeRect(){},measureText(s){return {width:s.length*8}},fillText(s){drawn.push(s)}}
 drawStreetInformationPanel(ctx,academyInformationContent(parseAcademyCurriculum(source)))
 assert(drawn.some(s=>s.includes('SFUMATO')));assert(drawn.some(s=>s.includes('25 min')))
 assert(drawn.some(s=>s.includes('date non renseignée')));assert(!drawn.some(s=>/\bUSD\b|\bEGLD\b|Met Open Access/.test(s)))
})

test('all 12 previously installed hall data mounts and 24 facade signs remain present and bounded',()=>{
 const expected=['daily','museum','editions','guide','academy','ads','lia','trading','liquidity','wallet','status','collective-gallery'].sort()
 const actual=buildings.filter(v=>interiorInformationPanel(v,roomFor(v))).map(v=>v.id).sort()
 assert.deepEqual(actual,expected)
 assert.equal(buildings.reduce((n,v)=>n+streetInformationPanels([v],v).length,0),24)
 for(const id of expected){const bld=b(id),room=roomFor(bld),p=interiorInformationPanel(bld,room),r=p.rect;
  assert(Math.abs(r.x)>=3.4&&r.y>=0&&r.y+r.h<=room.height&&Math.abs(r.x)+r.w/2<room.width/2&&Math.abs(r.z)<room.depth/2,id)
  assert(Math.abs(r.z-(room.terminal.z-1.6))>=.45||Math.abs(r.x)-r.w/2>=2.9,id)
 }
})
