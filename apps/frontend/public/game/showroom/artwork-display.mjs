import * as THREE from 'three';
export function containArtwork(width,height,maxW,maxH){if(![width,height,maxW,maxH].every(x=>Number.isFinite(x)&&x>0))throw Error('Artwork dimensions');const s=Math.min(maxW/width,maxH/height);return {width:width*s,height:height*s}}
export function originalArtworkTexture(canvas){const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.userData.originalAspect=canvas.width/canvas.height;return t}
export function artMaterial(texture){return new THREE.MeshBasicMaterial({map:texture,color:0xffffff,toneMapped:false,side:THREE.FrontSide})}
export function applyArtworkAspect(mesh,texture){const p=mesh.geometry.parameters;mesh.scale.set(1,1,1);if(texture?.userData.originalAspect){const f=containArtwork(texture.userData.originalAspect,1,p.width,p.height);mesh.scale.set(f.width/p.width,f.height/p.height,1)}mesh.material.toneMapped=false;mesh.material.needsUpdate=true;}
export function artworkClickEligible(entry,hit){return !!(entry?.kind==='original-art'&&hit?.entryId===entry.entryId&&Number.isFinite(hit.distance)&&hit.distance>0)}
