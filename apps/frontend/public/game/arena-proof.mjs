import {FOOTBALL_ENGINE_VERSION,FOOTBALL_V3_SPORTS,createFootballV3,stepFootballV3} from './arena-football-v3.mjs';
export {FOOTBALL_ENGINE_VERSION};
import {SPORTS,DT,createMatch,stepMatch,MATCH_ENGINE_VERSION} from './arena-match.mjs';
// Byte-identical v1 engine retained for old exported local receipts.
import {SPORTS as LEGACY_SPORTS,DT as LEGACY_DT,createMatch as createLegacyMatch,stepMatch as stepLegacyMatch} from './arena-match-v1.mjs';
export const ARENA_ENGINE_VERSION=MATCH_ENGINE_VERSION;
export const LEGACY_ARENA_ENGINE_VERSION='xa-arena-match-v1';
const supportedVersion=v=>v===ARENA_ENGINE_VERSION||v===LEGACY_ARENA_ENGINE_VERSION||v===FOOTBALL_ENGINE_VERSION;
const rulesFor=v=>v===FOOTBALL_ENGINE_VERSION?{sports:FOOTBALL_V3_SPORTS,dt:DT}:v===LEGACY_ARENA_ENGINE_VERSION?{sports:LEGACY_SPORTS,dt:LEGACY_DT}:{sports:SPORTS,dt:DT};
const neutral=Object.freeze({play:false,x:0,z:0,pass:false,shoot:false});
export function normalizeInput(input={}){
 return {play:input.play===true,x:Math.sign(Number(input.x)||0),z:Math.sign(Number(input.z)||0),pass:input.pass===true,shoot:input.shoot===true};
}
export function recordInput(log,tick,input){
 const next=normalizeInput(input),old=log.at(-1)?.input??neutral;
 if(Object.keys(next).every(k=>next[k]===old[k]))return next;
 log.push({tick,input:next});return next;
}
export function summarize(match){return {tick:match.tick,score:[...match.score],shots:[...match.shots],passes:[...match.passes],steals:[...match.steals]}}
export function buildMatchProof(match,log){
 if(!match.finished)throw Error('Rencontre non terminée');
 const version=match.engineVersion??LEGACY_ARENA_ENGINE_VERSION;if(!supportedVersion(version))throw Error('Version de rencontre');
 return {version,scope:'local-fictional-sports',sport:match.sport,clubs:[...match.clubs],seed:match.initialSeed,inputs:log.map(row=>({tick:row.tick,input:normalizeInput(row.input)})),result:summarize(match)};
}
const keys=(obj,expected)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===expected.length&&expected.every(k=>Object.hasOwn(obj,k));
const numberPair=v=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isSafeInteger(n)&&n>=0);
// The canonical receipt is an explicitly ordered schema, independent of JSON
// object-key order. This is a local replay fingerprint, not consensus,
// a signature, a trusted time, or a cross-runtime determinism guarantee.
export function canonicalMatchProof(proof){
 if(!keys(proof,['version','scope','sport','clubs','seed','inputs','result'])||!supportedVersion(proof.version)||proof.scope!=='local-fictional-sports'||!Object.hasOwn(rulesFor(proof.version).sports,proof.sport)||!Number.isInteger(proof.seed)||proof.seed<0||proof.seed>0xffffffff||!Array.isArray(proof.inputs)||!numberPair(proof.clubs)||proof.clubs[0]===proof.clubs[1]||proof.clubs.some(i=>i>3))throw Error('Format de preuve');
 const rules=rulesFor(proof.version),limit=Math.round(rules.sports[proof.sport].seconds/rules.dt);
 if(proof.inputs.length>limit)throw Error('Journal trop long');
 let previous=-1;
 const inputs=proof.inputs.map(row=>{
  if(!keys(row,['tick','input'])||!Number.isInteger(row.tick)||row.tick<=previous||row.tick<0||row.tick>=limit||!keys(row.input,['play','x','z','pass','shoot'])||['play','pass','shoot'].some(k=>typeof row.input[k]!=='boolean')||['x','z'].some(k=>![-1,0,1].includes(row.input[k])))throw Error('Entrée de jeu invalide');
  previous=row.tick;return {tick:row.tick,input:normalizeInput(row.input)};
 });
 const r=proof.result;
 if(!keys(r,['tick','score','shots','passes','steals'])||r.tick!==limit||!['score','shots','passes','steals'].every(k=>numberPair(r[k])&&r[k].every(n=>n<=limit*3)))throw Error('Résultat invalide');
 return {version:proof.version,scope:'local-fictional-sports',sport:proof.sport,clubs:[...proof.clubs],seed:proof.seed,inputs,result:{tick:r.tick,score:[...r.score],shots:[...r.shots],passes:[...r.passes],steals:[...r.steals]}};
}
export function replayMatchProof(proof){
 const p=canonicalMatchProof(proof),legacy=p.version===LEGACY_ARENA_ENGINE_VERSION,metric=p.version===FOOTBALL_ENGINE_VERSION,match=(legacy?createLegacyMatch:metric?createFootballV3:createMatch)(p.sport,p.seed,p.clubs),step=legacy?stepLegacyMatch:metric?stepFootballV3:stepMatch;let i=0,input=neutral;
 while(!match.finished){if(p.inputs[i]?.tick===match.tick)input=p.inputs[i++].input;step(match,input)}
 const result=summarize(match);
 if(JSON.stringify(result)!==JSON.stringify(p.result))throw Error('Résultat non reproductible');
 return result;
}
export async function hashMatchProof(proof){
 const canonical=canonicalMatchProof(proof);replayMatchProof(canonical);
 const bytes=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(canonical)));
 return [...new Uint8Array(bytes)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
