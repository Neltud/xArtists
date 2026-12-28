import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {surveyTile} from '../public/game/heritage/survey-experience/city-heritage-terrain.mjs';import {SURVEY_FILES} from '../public/game/heritage/survey-experience/survey-source.mjs';import {makeSurveyWalker,walkSurvey} from '../public/game/heritage/survey-experience/survey-walker.mjs';
for(const id of Object.keys(SURVEY_FILES))test(id+' real metric walk, measured height, perimeter',()=>{
 const s=JSON.parse(readFileSync(new URL('../public/game/heritage/survey-experience/'+SURVEY_FILES[id].path,import.meta.url)));const t=surveyTile(s);let p=makeSurveyWalker(t);
 for(let i=0;i<100;i++){p=walkSurvey(t,p,{forward:1,strafe:0,yaw:0,dt:.05});assert.equal(p.y,t.groundAt(p.x,p.z))}
 assert(Math.abs(p.z+11)<1e-8);assert.equal(p.x,0);
 for(let i=0;i<5000;i++)p=walkSurvey(t,p,{forward:1,strafe:0,yaw:0,dt:.05});
 assert(p.z>=-t.extent/2+.35);assert(p.z< -t.extent/2+1);
 assert.equal(p.y,t.groundAt(p.x,p.z));assert.equal(walkSurvey(t,p,{forward:1,dt:100,yaw:0}),p);
});
