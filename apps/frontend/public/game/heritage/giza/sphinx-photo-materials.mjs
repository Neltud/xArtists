import * as THREE from 'three';
import records from './sphinx-photo-records.mjs';
import frontalRecords from './sphinx-frontal-records.mjs';
// Actual Sphinx-derived separately CC BY-SA4 photo samples; no calibrated
// texture/scan claim. Digest, size, selected resolution, same-origin only.
export async function loadSphinxPhotoMaterials({mobile,renderer,fetcher=globalThis.fetch}={}){
 const size=mobile?512:1024,root=new URL('./materials/sphinx-photo/',import.meta.url),all=[];
 async function read(r,zone){const res=await fetcher(new URL(r.file,root),{credentials:'same-origin',redirect:'error'});if(!res.ok)throw Error('stone photo unavailable');const bytes=await res.arrayBuffer();if(bytes.byteLength!==r.bytes||[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('')!==r.sha256)throw Error('stone photo digest');const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));try{const map=await new THREE.TextureLoader().loadAsync(url);if(map.image.width!==size||map.image.height!==size){map.dispose();throw Error('stone photo size')}map.colorSpace=THREE.SRGBColorSpace;if(zone!=='frontal')map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=Math.min(mobile?4:8,renderer?.capabilities?.getMaxAnisotropy?.()??1);all.push(map);return [zone,map]}finally{URL.revokeObjectURL(url)}}
 const results=await Promise.allSettled([...['body','head','masonry'].map(zone=>read(records.find(q=>q.zone===zone&&q.size===size),zone)),read(frontalRecords.find(q=>q.size===size),'frontal')]);if(results.slice(0,3).some(q=>q.status!=='fulfilled')){all.forEach(t=>t.dispose());return null}return Object.fromEntries(results.filter(q=>q.status==='fulfilled').map(q=>q.value));
}
// Body retains original archive-informed weathered bands. Face atlas is a
// separate CC BY-SA photo derivative, bounded to local front-normal direction
// and actual head silhouette; side/back keep source stone PBR. Never a scan.
export function applySphinxSurface(material,photo,zone,faceAtlas=null){
 if(photo){material.map=photo;material.color.setHex(0xffffff);material.normalScale.set(zone==='head'?.45:.76,zone==='head'?.45:.76);}
 if(zone==='head'&&!faceAtlas)return material;
 const old=material.onBeforeCompile?.bind(material);material.onBeforeCompile=shader=>{old?.(shader);
 shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSphinxLocal;\nvarying vec3 vSphinxNormalLocal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSphinxLocal=position;\nvSphinxNormalLocal=normal;');
 shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSphinxLocal;\nvarying vec3 vSphinxNormalLocal;'+(zone==='head'?'\nuniform sampler2D xaSphinxFrontal;':''));
 if(zone==='head')shader.uniforms.xaSphinxFrontal={value:faceAtlas};
 const code=zone==='body'? `float h=vSphinxLocal.y+.015*vSphinxLocal.x+.12*sin(vSphinxLocal.x*.31);
 float d=min(min(abs(h-3.7),abs(h-4.65)),min(abs(h-5.65),abs(h-6.9)));
 d=min(d,min(min(abs(h-8.17),abs(h-9.35)),min(abs(h-10.45),abs(h-11.35))));
 float shade=1.0-.26*exp(-pow(d/.20,2.0))+.09*sin(h*2.9);
 diffuseColor.rgb*=shade;`:zone==='head'?`vec3 nn=normalize(vSphinxNormalLocal);
 vec2 uvFace=vec2(.5-vSphinxLocal.z/10.30,(vSphinxLocal.y-14.34)/5.88);
 float inside=step(0.,uvFace.x)*step(uvFace.x,1.)*step(0.,uvFace.y)*step(uvFace.y,1.);
 vec4 faceColor=texture2D(xaSphinxFrontal,clamp(uvFace,0.,1.));
 float frontWeight=smoothstep(.22,.82,nn.x)*inside;
 // Source colour processed from real frontal photograph with approximate
 // manual landmark warp. Only frontal surfaces, never side/back projection.
 diffuseColor.rgb=mix(diffuseColor.rgb,faceColor.rgb,faceColor.a*frontWeight*.91);`:`vec3 nn=normalize(vSphinxNormalLocal);
 float sideWeight=1.0-smoothstep(.40,.82,abs(nn.y));
 // Joint traces follow dominant vertical face, not diagonal stripes across
 // top of paw. Original irregular courses, not exact historic block count.
 float across=abs(nn.x)>abs(nn.z)?vSphinxLocal.z:vSphinxLocal.x;
 float yy=vSphinxLocal.y*3.25+.13*sin(vSphinxLocal.y*7.9);
 float row=floor(yy),variation=fract(sin(row*78.233)*43758.5453);
 float xx=across*(1.55+.7*variation)+mod(row,2.0)*.46+.085*sin(across*2.7+row);
 vec2 f=fract(vec2(xx,yy+.025*sin(xx*2.17+row)));
 float joint=max(1.0-smoothstep(.016,.052+fwidth(xx),min(f.x,1.0-f.x)),1.0-smoothstep(.022,.048+fwidth(yy),min(f.y,1.0-f.y)));
 float masonryPatch=.96+.06*variation+.035*sin(across*2.3+row*1.6);
 diffuseColor.rgb*=masonryPatch*(1.0-.16*joint*sideWeight);`;
 shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+code);
 };material.customProgramCacheKey=()=> 'archive-sphinx-local-relief-v4-'+zone;material.needsUpdate=true;return material;
}
