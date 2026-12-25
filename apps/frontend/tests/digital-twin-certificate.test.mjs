import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// Use the runtime's TypeScript stripping where available, or the project's
// existing esbuild compiler. Do not execute a wallet or dispatch an intent.
const source=readFileSync(new URL('../src/lib/digitalTwinCertificate.ts',import.meta.url),'utf8');
const moduleTools=await import('node:module');
const code=typeof moduleTools.stripTypeScriptTypes==='function'?moduleTools.stripTypeScriptTypes(source):
 (await (await import('esbuild')).transform(source,{loader:'ts',format:'esm',target:'es2022'})).code;
const {createMetricCertificate,createBrowserApproxCertificate,canMintOneOfOne}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const valid={title:'Local fixture sculpture',artist:'Fixture',scaleBarCm:20,imageCount:80,heightCm:24,widthCm:12,depthCm:9,sha256:'a'.repeat(64),holeRatio:0,watertight:true,vertexCount:1200,faceCount:2400};
test('valid historical paper metric certificate remains eligible without representing a physical or on-chain verification',()=>{
 const cert=createMetricCertificate(valid);assert.equal(cert.grade,'metric-certified');assert.equal(cert.metric.scaleApplied,true);assert.match(cert.disclaimer,/paper/i);assert.equal(canMintOneOfOne(cert).ok,true);
 // Optional historic measurements/counts are not mandatory; provided ones are checked.
 const historical=structuredClone(cert);delete historical.capture.scaleBarCount;delete historical.mesh.vertexCount;delete historical.mesh.faceCount;assert.equal(canMintOneOfOne(historical).ok,true);
 const browser=createBrowserApproxCertificate({title:'fixture',artist:'fixture',heightCm:24,widthCm:12,depthCm:9,imageCount:80});assert.equal(canMintOneOfOne(browser).ok,false);
});
test('known invalid measurement certificate is downgraded and cannot pass even if a caller forges the grade',()=>{
 const invalid=createMetricCertificate({...valid,scaleBarCm:0,heightCm:0,widthCm:-1,depthCm:0,sha256:'not-a-sha256',holeRatio:NaN,watertight:false});
 assert.notEqual(invalid.grade,'metric-certified');assert.equal(invalid.metric.scaleApplied,false);assert.equal(canMintOneOfOne(invalid).ok,false);
 const forged={...invalid,grade:'metric-certified',metric:{...invalid.metric,scaleApplied:true}};assert.equal(canMintOneOfOne(forged).ok,false);
});
test('paper eligibility fails closed independently for each malformed measurement, hash, capture, or topology field',()=>{
 const changes=[
  c=>{c.metric.heightCm=0},c=>{c.metric.widthCm=-1},c=>{c.metric.depthCm=Infinity},c=>{c.metric.heightCm=NaN},c=>{c.metric.widthCm='12'},c=>{c.metric.circumferenceCm=0},c=>{c.metric.unit='mm'},c=>{c.metric.scaleApplied=1},
  c=>{c.capture.scaleBarCm=0},c=>{c.capture.scaleBarCm=Infinity},c=>{c.capture.scaleBarCount=0},c=>{c.capture.imageCount=39},c=>{c.capture.imageCount=40.5},c=>{c.capture.imageCount=Infinity},
  c=>{c.mesh.sha256='not-a-sha256'},c=>{c.mesh.sha256='g'.repeat(64)},c=>{c.mesh.sha256='a'.repeat(63)},c=>{c.mesh.sha256='a'.repeat(64)+'\n'},c=>{c.mesh.vertexCount=0},c=>{c.mesh.faceCount=NaN},c=>{c.mesh.format='png'},
  c=>{c.qc.holeRatio=NaN},c=>{c.qc.holeRatio=Infinity},c=>{c.qc.holeRatio=-.01},c=>{c.qc.holeRatio=.081},c=>{c.qc.watertight=false},c=>{delete c.qc.watertight},c=>{c.pipeline.engine='browser-approx'},c=>{delete c.capture},c=>{delete c.metric},c=>{delete c.mesh},c=>{delete c.qc},c=>{delete c.pipeline}
 ];
 for(const change of changes){const c=createMetricCertificate(valid);change(c);assert.equal(canMintOneOfOne(c).ok,false,String(change));}
 assert.equal(canMintOneOfOne(null).ok,false);const edge=createMetricCertificate({...valid,holeRatio:.08,sha256:'A'.repeat(64)});assert.equal(canMintOneOfOne(edge).ok,true);
});
