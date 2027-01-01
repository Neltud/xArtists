import * as THREE from 'three';
import {loadActorRuntime} from '../heritage/giza/actor-runtime.mjs';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildPremiumBookshop,loadPremiumBookshopAssets} from './scene.mjs';
import {premiumRoomValid,cameraPose,firstVisibleTarget} from './visit-contract.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Not a second game: no event handlers for locomotion or camera, no clock,
// no store, no service callers. One scene render from accepted city camera.
export async function createPremiumBookshopView({room,stage,quality='auto',onLost}){
 if(!premiumRoomValid(room)||!stage)throw Error('Bookshop geometry authority mismatch');
 let renderer,model,assets,env,pmrem,environmentTarget,actor,disposed=false,lostHandler,previousTime=null,lastShadow=0;
 const resident=Object.freeze({x:-4.2,z:.60});const actorAbort=new AbortController();
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(62,1,.04,45),ray=new THREE.Raycaster(),center=new THREE.Vector2(0,0);
 const dispose=()=>{
  if(disposed)return;disposed=true;actorAbort.abort();
  if(renderer&&lostHandler)renderer.domElement.removeEventListener('webglcontextlost',lostHandler);
  for(const release of [()=>actor?.dispose(),()=>{if(model)model.dispose();else {assets?.forEach(t=>{t.dispose();t.userData.bitmap?.close();});assets?.modelPayloads?.clear();}},()=>environmentTarget?.dispose(),()=>pmrem?.dispose(),()=>env?.dispose(),()=>renderer?.dispose(),()=>renderer?.forceContextLoss(),()=>renderer?.domElement.remove()]){try{release();}catch(e){console.warn('Premium room cleanup incomplete',e);}}
 };
 try{
  // Resolve only exact same-origin authored scene pack; asset loader must verify
  // its source manifest before constructing any real display geometry.
  assets=await loadPremiumBookshopAssets({THREE,baseURL:new URL('./premium-bookshop-assets/',import.meta.url)});
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.domElement.id='premiumBookshopCanvas';renderer.domElement.setAttribute('aria-hidden','true');
  renderer.domElement.style.pointerEvents='none';
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
  renderer.shadowMap.enabled=quality!=='performance';renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  pmrem=new THREE.PMREMGenerator(renderer);env=new RoomEnvironment();environmentTarget=pmrem.fromScene(env,.04);scene.environment=environmentTarget.texture;scene.environmentIntensity=.36;
  scene.background=new THREE.Color(0x191714);
  const tier=window.innerWidth<700||matchMedia('(pointer:coarse)').matches||quality==='performance'?'mobile':'high';
  model=buildPremiumBookshop({THREE,room,assets,quality:tier});
  if(!model?.scene||!(model.targets instanceof Map)||!['bookshop-atlas','bookshop-memo','bookshop-forma','terminal'].every(k=>model.targets.get(k)?.isObject3D))throw Error('Missing world targets');
  // Existing local rig and fully embedded exact textures/animations. The generic
  // fictional librarian has no independent navmesh or progress authority.
  // No actor means no admission: avoid fallback silhouette/invisible collider.
  actor=await loadActorRuntime({mode:tier==='mobile'?'mobile':'desktop',assetBaseURL:new URL('../heritage/giza/assets/actors/',import.meta.url),signal:actorAbort.signal});
  const binding=actor.textureBindings;if(binding?.textureSources!==7||binding.skinnedMeshes!==4||binding.textureSize!==(tier==='mobile'?1024:2048)||binding.baseColorSources!==3)throw Error('Bookshop exact actor texture bindings unavailable');
  actor.anchor.position.set(resident.x,0,resident.z);actor.anchor.rotation.y=Math.atan2(room.entry.x-resident.x,room.entry.z-resident.z);
  actor.anchor.traverse(o=>{if(o.isSkinnedMesh){o.castShadow=true;o.receiveShadow=true;}});
  model.scene.add(actor.anchor);model.targets.set('resident',actor.anchor);
  scene.add(model.scene);
  scene.updateMatrixWorld(true);
  for(const [,o] of model.targets){let n=o;while(n&&n!==model.scene)n=n.parent;if(n!==model.scene)throw Error('Detached interaction target');}
  lostHandler=e=>{e.preventDefault();if(!disposed)onLost?.();};renderer.domElement.addEventListener('webglcontextlost',lostHandler);
  let w=0,h=0,ratio=0,ready=false,firstFrame=true;
  const setPose=opts=>{
   const rect=stage.getBoundingClientRect(),width=Math.round(rect.width),height=Math.round(rect.height);
   if(width<1||height<1)return false;
   const dpr=clamp(Math.min(window.devicePixelRatio||1,quality==='performance'?1:1.55)*(Number.isFinite(opts.scale)?clamp(opts.scale,.65,1):1),quality==='performance'?.7:.9,1.55);
   if(width!==w||height!==h||dpr!==ratio){w=width;h=height;ratio=dpr;renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);}
   const p=cameraPose({...opts,aspect:w/h});if(!p)return false;
   camera.position.set(...p.eye);camera.lookAt(...p.center);camera.fov=p.fov;camera.aspect=w/h;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);ready=true;return true;
  };
  const hit=opts=>{
   if(disposed||renderer.getContext().isContextLost()||!setPose(opts)||!ready)return null;
   scene.updateMatrixWorld(true);ray.setFromCamera(center,camera);ray.near=.04;ray.far=5.0;
   // Nearest actual visible mesh wins; a wall/table/body that precedes
   // the physical target occludes it. No invisible hitbox or proximity-only credit.
   const hits=ray.intersectObject(model.scene,true).filter(h=>{let n=h.object;while(n){if(n.visible===false)return false;n=n.parent;}return h.object.isMesh===true;});
   return firstVisibleTarget(model.targets,hits);
  };
  return {mount(){if(disposed||renderer.getContext().isContextLost())throw Error('Disposed or unavailable view');stage.append(renderer.domElement);},render(opts){if(disposed||renderer.getContext().isContextLost()||!setPose(opts))return false;const now=performance.now(),dt=previousTime===null?0:Math.min(.1,Math.max(0,(now-previousTime)/1000));previousTime=now;
  const targetYaw=Math.atan2(opts.player.x-resident.x,opts.player.z-resident.z),delta=Math.atan2(Math.sin(targetYaw-actor.anchor.rotation.y),Math.cos(targetYaw-actor.anchor.rotation.y));
  actor.anchor.rotation.y+=clamp(delta,-3*dt,3*dt);actor.update(dt);
  if(now-lastShadow>=250){lastShadow=now;renderer.shadowMap.needsUpdate=true;}
  renderer.render(scene,camera);if(firstFrame){firstFrame=false;if(renderer.getContext().getError()!==renderer.getContext().NO_ERROR)throw Error('Premium WebGL error');}renderer.domElement.dataset.threeRevision=THREE.REVISION;renderer.domElement.dataset.triangles=String(renderer.info.render.triangles);renderer.domElement.dataset.drawCalls=String(renderer.info.render.calls);renderer.domElement.dataset.actorState='verified-textured-rig';renderer.domElement.dataset.actorTextureSources=String(binding.textureSources);renderer.domElement.dataset.actorTextureSize=String(binding.textureSize);return true;},hit,residentPose(){return !disposed&&actor?resident:null},greet(distanceMeters){return !disposed&&actor?.interact({kind:'Wave',confirmed:true,distanceMeters})},setEditorialState(s){model.setEditorialState?.(s)},dispose,
    telemetry(){return {triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures};}};
 }catch(e){dispose();throw e;}
}
