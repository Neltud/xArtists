import * as THREE from 'three';
import {createFootprintTrail} from './footprint-trail.mjs';
// Tiny procedural texture of a shoe impression: heel and forefoot, irregular
// sole grooves, faint sand rim. Not a real archaeological print or photograph.
export function footprintTexture(){const w=48,h=96,d=new Uint8Array(w*h*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){let x=(i+.5)/w*2-1,y=(j+.5)/h*2-1;
 const ellipse=(cx,cy,rx,ry)=>Math.sqrt(((x-cx)/rx)**2+((y-cy)/ry)**2);
 const fore=ellipse(.07,.31,.73,.60),heel=ellipse(-.07,-.56,.54,.35),edge=Math.min(fore,heel),ring=Math.max(0,1-Math.abs(edge-1)/.17),inside=Math.max(0,Math.min(1,(1.02-edge)*8)),groove=.72+.28*Math.sin(y*31+x*3)*Math.sin(y*31+x*3),noise=.83+.17*Math.sin(i*12.98+j*78.23);
 let q=(j*w+i)*4;d[q]=ring>inside?201:94;d[q+1]=ring>inside?166:75;d[q+2]=ring>inside?118:51;d[q+3]=Math.round(255*Math.max(inside*.65*groove,ring*.22)*noise);
 }let tx=new THREE.DataTexture(d,w,h,THREE.RGBAFormat);tx.colorSpace=THREE.SRGBColorSpace;tx.magFilter=THREE.LinearFilter;tx.minFilter=THREE.LinearFilter;tx.needsUpdate=true;return tx;}
export function createFootprintRenderer({scene,...options}){const trail=createFootprintTrail(options),verticesPer=35,indicesPer=4*6*6,count=trail.max,positions=new Float32Array(count*verticesPer*3),uv=new Float32Array(count*verticesPer*2),colors=new Float32Array(count*verticesPer*4),indices=new Uint16Array(count*indicesPer),geo=new THREE.BufferGeometry();
 for(let k=0;k<count;k++){for(let j=0;j<7;j++)for(let i=0;i<5;i++){let v=k*verticesPer+j*5+i;uv.set([i/4,j/6],v*2);if(i<4&&j<6){let q=k*indicesPer+(j*4+i)*6;indices.set([v,v+5,v+1,v+1,v+5,v+6],q);}}}
 geo.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setAttribute('color',new THREE.BufferAttribute(colors,4).setUsage(THREE.DynamicDrawUsage));geo.setIndex(new THREE.BufferAttribute(indices,1));geo.setDrawRange(0,0);
 const texture=footprintTexture(),mat=new THREE.MeshBasicMaterial({map:texture,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:THREE.DoubleSide}),mesh=new THREE.Mesh(geo,mat);mesh.name='virtual-transient-footprints';mesh.userData.occluder=false;mesh.raycast=()=>{};mesh.frustumCulled=false;mesh.renderOrder=3;scene.add(mesh);let countDrawn=0,lastPaint=-Infinity,changed=true;
 function accept(step){let prior=trail.count,m=trail.accept(step);if(m.length||trail.count!==prior)changed=true;return m;}
 function paint(time){if(!changed&&time-lastPaint<180)return false;if(!changed&&!trail.count&&!countDrawn)return false;const samples=trail.visible(time);lastPaint=time;changed=false;for(let k=0;k<samples.length;k++){let m=samples[k];positions.set(m.positions,k*verticesPer*3);for(let i=0;i<verticesPer;i++){let q=(k*verticesPer+i)*4;colors.set([1,1,1,m.alpha],q)}}geo.setDrawRange(0,samples.length*indicesPer);if(samples.length)for(let k of ['position','color']){let attr=geo.getAttribute(k);attr.clearUpdateRanges();attr.addUpdateRange(0,samples.length*verticesPer*attr.itemSize);attr.needsUpdate=true;}countDrawn=samples.length;return true;}
 function clear(){trail.clear();changed=true;geo.setDrawRange(0,0);countDrawn=0;}
 return {accept,paint,clear,mesh,get count(){return countDrawn},dispose(){clear();scene.remove(mesh);geo.dispose();mat.dispose();texture.dispose();}};
}
