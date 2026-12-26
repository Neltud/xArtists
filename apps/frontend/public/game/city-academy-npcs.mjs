// Local, deterministic educational residents of Académie Sfumato.
// Five existing residents, original artwork IDs unchanged. Their occupations,
// hours and interactions are fiction; knowledge is from the dated catalogue.
// No LLM, account, API credential, investment advice, payment or reward claim.
import {placeInformation} from './city-place-info.mjs';
import {cityLight} from './city-life.mjs';
export const academyMemoryKey='culture-city-academy-dialogue-v1';
const residents=Object.freeze({
 'local-80':{name:'Élodie',role:'Médiatrice des collections',topics:['academy','museum'],partner:'local-84',pairSign:1},
 'local-81':{name:'Ansel',role:'Historien du patrimoine',topics:['tours','rwa'],partner:'local-82',pairSign:1},
 'local-82':{name:'Naël',role:'Ingénieur des jumeaux numériques',topics:['twin','lab'],partner:'local-81',pairSign:-1},
 'local-83':{name:'Maïa',role:'Artiste de l’atelier',topics:['world-rights','gallery-builder'],partner:null,pairSign:0},
 'local-84':{name:'Soline',role:'Documentaliste MultiversX',topics:['nft-factory','wallet','tro'],partner:'local-80',pairSign:-1}
});
export const academyResident=p=>p?.place==='academy'&&p.localResident&&Object.hasOwn(residents,p.id)?residents[p.id]:null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>t*t*(3-2*t);
const wraps=(a,n)=>((a%n)+n)%n;
const minutes=s=>wraps((Number.isFinite(s)?s:0)+35,240);
// 10 seconds = one simulated hour. The actual game clock starts at 06:00.
// Meetings 10–12 and 15–17, with a continuous ramp into existing paths.
const windowAt=(t,start,end)=>smooth(clamp((t-start)/5,0,1))*smooth(clamp((end-t)/5,0,1));
const period=seconds=>{const h=cityLight((Number.isFinite(seconds)?seconds:0)+35).hour;return h<6||h>=22?'quiet':h<9?'morning':h<12?'study':h<14?'pause':h<18?'work':'evening'};
const dayActivities={
 quiet:['Relit les inventaires','Veille sur les archives','Vérifie ses notes','Dessine en silence','Relit les références'],
 morning:['Prépare les cartels','Prépare son carnet historique','Prépare un relevé','Prépare une esquisse','Prépare le registre'],
 study:['Étudie les collections','Étudie le patrimoine','Compare des modèles','Étudie une licence','Étudie la provenance'],
 pause:['Fait une pause à l’Académie','Observe les façades','Se promène','Observe la lumière','Se promène'],
 work:['Prépare une médiation','Recense des sites','Teste un modèle','Travaille sur son esquisse','Classe les identifiants NFT'],
 evening:['Relit son carnet','Résume une découverte','Note les limites de ses tests','Range ses croquis','Relit les sources']
};
const meetingActivities={
 'local-80':'Échange sur les collections et leur provenance',
 'local-84':'Échange sur les collections et leur provenance',
 'local-81':'Discute de la conservation du patrimoine',
 'local-82':'Discute de la numérisation du patrimoine'
};
// Same prevalidated anchor and path segment as the old local patrol. The
// scheduler changes speed, pause, facing and mutual meeting at 1.2 m, not
// addresses or the authoritative collision. It is continuous across midnight.
export function academyRoutine(p,seconds,offset,velocity){
 const r=academyResident(p);if(!r)return null;
 const t=minutes(seconds),stage=period(seconds),i=Number(p.id.slice(6))-80;
 const meet=r.partner?Math.max(windowAt(t,40,60),windowAt(t,90,110)):0;
 const rest=Math.max(windowAt(t,60,80),windowAt(t,160,240),windowAt(t,0,30));
 const base=offset*(1-rest),u=base*(1-meet)+r.pairSign*meet;
 const dt=.005,blendAt=ts=>{
  const q=minutes(ts),m=r.partner?Math.max(windowAt(q,40,60),windowAt(q,90,110)):0,rs=Math.max(windowAt(q,60,80),windowAt(q,160,240),windowAt(q,0,30));
  const next=clamp(offset+velocity*(ts-seconds),-1,1);
  return next*(1-rs)*(1-m)+r.pairSign*m;
 };
 const du=(blendAt(seconds+dt)-blendAt(seconds-dt))/(2*dt),speed=Math.hypot(p.dx,p.dz)*Math.abs(du),walking=speed>.05;
 const chatting=meet>.95,partner=chatting?r.partner:null,gesture=chatting?((Math.floor(t/3)+(r.pairSign>0?0:1))%2?'listen':'talk'):walking?'none':stage==='quiet'||stage==='work'?'sketch':'observe';
 const facing=chatting?Math.atan2(p.dx*r.pairSign,-p.dz*r.pairSign):walking?Math.atan2(p.dx*du,-p.dz*du):p.phase;
 return {x:p.x+p.dx*u,z:p.z+p.dz*u,moving:walking,speed:walking?speed:0,facing,gesture,partner,activity:chatting?meetingActivities[p.id]:dayActivities[stage][i],academyRole:r.role,routine:stage,meeting:chatting};
}
// Questions are original checks on the short, already reviewed factual
// paraphrases in place-information.json. They never substitute unsourced facts.
// Choice labels are intentionally not prices or trading recommendations.
const lessons=Object.freeze({
 academy:{q:'Qu’est-ce qui aide à transmettre le savoir d’une collection ?',a:['Sa documentation et sa médiation','Son prix seulement','La supprimer de son contexte'],ok:0},
 museum:{q:'Quelle mission revient au musée ?',a:['Détruire les traces anciennes','Conserver, documenter et transmettre','Promettre une hausse des prix'],ok:1},
 tours:{q:'Pourquoi protéger les monuments historiques ?',a:['Fixer les prix de toutes les œuvres','Créer un marché financier mondial','Conserver et transmettre des lieux et objets d’intérêt historique ou artistique'],ok:2},
 rwa:{q:'L’achat de l’objet physique transfère-t-il automatiquement tous les droits sur la création ?',a:['Non, il faut vérifier les droits','Oui, toujours','Seulement si le prix est élevé'],ok:0},
 twin:{q:'Un jumeau numérique est-il l’objet physique lui-même ?',a:['Oui','Non, c’est un modèle de l’entité','Seulement si le modèle est en 3D'],ok:1},
 lab:{q:'Un essai d’IA doit notamment rendre visibles…',a:['Des promesses de résultat','Uniquement une note finale','Son contexte et ses limites'],ok:2},
 'world-rights':{q:'Avant une réutilisation commerciale, que faut-il contrôler ?',a:['La licence et ses conditions','Uniquement la couleur','La taille de l’image'],ok:0},
 'gallery-builder':{q:'Qu’est-ce qui facilite l’accès à une exposition numérique ?',a:['Cacher les descriptions','Des descriptions et commandes clavier','Exiger un achat avant lecture'],ok:1},
 'nft-factory':{q:'Qu’est-ce qui identifie un NFT natif sur MultiversX ?',a:['Un prix en euros','Une image seule','La collection ESDT et le nonce'],ok:2},
 wallet:{q:'À qui peux-tu communiquer ta phrase de récupération ?',a:['À personne','À un panneau public','À un guide inconnu'],ok:0},
 tro:{q:'La présence d’un actif sur une blockchain garantit-elle sa valeur ?',a:['Oui','Non','Seulement après une hausse'],ok:1}
});
function validRecord(v){return v&&typeof v==='object'&&!Array.isArray(v)}
export function readAcademyMemory(raw){
 let source;try{source=typeof raw==='string'?(raw.length<=8192?JSON.parse(raw):null):raw}catch{return Object.create(null)}
 const out=Object.create(null);if(!validRecord(source))return out;
 for(const [id,r] of Object.entries(residents)){
  const s=Object.hasOwn(source,id)?source[id]:null;if(!validRecord(s))continue;
  const seen=r.topics.filter(k=>Array.isArray(s.seen)&&s.seen.includes(k));
  const mastered=seen.filter(k=>Array.isArray(s.mastered)&&s.mastered.includes(k));
  const visits=Number.isSafeInteger(s.visits)?clamp(s.visits,0,99):0;
  if(seen.length||visits)out[id]={visits,seen,mastered};
 }
 return out;
}
const ensure=(m,id)=>m[id]??(m[id]={visits:0,seen:[],mastered:[]});
function lessonInfo(catalog,topic){
 const q=lessons[topic],info=placeInformation(catalog,topic);
 if(!q||!info||typeof info.fr!=='string'||!info.fr||typeof info.titleFr!=='string'||!info.titleFr||!info.source?.name||!/^\d{4}-\d{2}-\d{2}$/.test(info.reviewedOn))return null;
 try{const u=new URL(info.source.url);if(u.protocol!=='https:'||u.username||u.password)return null}catch{return null}
 return {id:topic,title:info.titleFr,fact:info.fr,source:{name:info.source.name,url:info.source.url},reviewedOn:info.reviewedOn,question:q.q,answers:[...q.a],destination:topic};
}
export function beginAcademyDialogue(p,progress,memory,catalog){
 const r=academyResident(p);if(!r)return null;
 const next=readAcademyMemory(memory),m=ensure(next,p.id),repeat=m.visits>0;m.visits=Math.min(99,m.visits+1);
 const topics=r.topics.map(id=>({id,info:lessonInfo(catalog,id),mastered:m.mastered.includes(id),seen:m.seen.includes(id)})).filter(t=>t.info).sort((a,b)=>Number(a.mastered)-Number(b.mastered)||Number(a.seen)-Number(b.seen));
 const visited=Array.isArray(progress?.visited)?progress.visited:[],solved=Array.isArray(progress?.solved)?progress.solved:[];
 const cue=topics.every(t=>t.mastered)&&topics.length?'Tu as réussi tous mes petits exercices. On peut les réviser.':repeat?'Reprenons là où nous en étions.':p.meeting?'Je termine un échange avec mon collègue. Viens étudier avec nous.':'Bienvenue à l’Académie. J’ai quelques repères à partager.';
 const context=visited.includes('academy')?(solved.includes('academy')?' Tu as déjà accompli la mission de l’Académie.':' Tu connais déjà ce lieu ; complète ta visite à ton rythme.'):' Tu peux ensuite découvrir le lieu en 3D.';
 return {role:r.name+' · '+r.role,text:cue+context,topics:topics.map(t=>({id:t.id,title:t.info.title,mastered:t.mastered})),memory:next,destination:'academy',available:topics.length>0};
}
export function studyAcademyTopic(p,topic,memory,catalog){
 const r=academyResident(p),info=r?.topics.includes(topic)?lessonInfo(catalog,topic):null;if(!info)return null;
 const next=readAcademyMemory(memory),m=ensure(next,p.id);if(!m.seen.includes(topic))m.seen.push(topic);
 return {...info,memory:next,mastered:m.mastered.includes(topic)};
}
export function answerAcademyTopic(p,topic,index,memory,catalog){
 const r=academyResident(p),info=r?.topics.includes(topic)?lessonInfo(catalog,topic):null;
 if(!info||!Number.isInteger(index)||index<0||index>=info.answers.length)return null;
 const next=readAcademyMemory(memory),m=ensure(next,p.id);
 if(!m.seen.includes(topic))return null;
 const correct=index===lessons[topic].ok;
 if(correct&&!m.mastered.includes(topic))m.mastered.push(topic);
 return {correct,memory:next,text:correct?'Bien compris. Repère acquis.':'Pas encore. Relis le repère et essaie une autre réponse.',destination:info.destination};
}
