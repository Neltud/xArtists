import { AnimationClip, AnimationMixer, Group, LoopOnce, LoopRepeat, LoadingManager } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Isolated candidate only: the scene, collision authority and NPC identity are
// deliberately external. A valid runtime does not admit any asset into a game.
const names = (s) => Object.freeze(s.split(' '));
const allClips = names('Idle Walk Wave Talk Confident Argue Cheer Laugh Drink Clap Think Shrug Phone');
const mobileClips = names('Idle Walk Wave Talk Think');
const activeClips = names('Idle Walk Talk Wave');
const makeContract = (filename, bytes, sha256, textureSize, clipNames) => Object.freeze({filename,bytes,sha256,textureSize,clipNames,triangles:7456,vertices:4765,joints:80,morphs:52,meshNames:names('Body Hair Outfit_original Skin_original')});
export const ACTOR_CONTRACT = Object.freeze({
  desktop:makeContract('carlos-original-2k.glb',10958032,'bc9342ed44f71c2000fadb3d039b7c48482090d5bb58f4eafb72538657214b45',2048,allClips),
  mobile:makeContract('carlos-mobile-1k.glb',4918368,'59784f168000a2596b9e06bff10799e31431d903583ff344e3f713bcdf66c4cb',1024,mobileClips),
});
export const ACTOR_CREDITS = Object.freeze({
  source:'Microsoft Rocketbox Avatar Library © 2020 Microsoft (MIT)',
  sourceURL:'https://github.com/microsoft/Microsoft-Rocketbox',
  conversion:'Avatar Studio © 2026 Rohit Biradar (MIT)',
  conversionURL:'https://github.com/memoriesrohit/avatar-studio/tree/2fd9ec82fbe1613d40ae38aadcca3f410725f740',
  licenseFiles:names('upstream-LICENSE.md LICENSE THIRD_PARTY_NOTICES.md'),
  derivative:'Local original-outfit subset; mobile texture downsampling and five original clips. In-place animation adaptation only.',
  requirement:'Retain both full MIT notices and their copyright statements with all copies/substantial portions. No source endorsement or real-world identity implied.',
});
export const ACTOR_VISUAL_LIMITS = Object.freeze({
  quality:'Evaluation actor intended for mid-distance gameplay; no photoreal or film-quality claim.',
  actorName:'Fictional visitor (not a named real person)',
  talk:'Body motion only; Talk is not audio, phoneme timing, or lip-sync.',
  motion:'World position, yaw, collision and mission progress remain under scene authority.',
  nominalWalkMetersPerSecond:1.012,
  conversationRangeMeters:2.8,
});
function modeContract(mode){if(!Object.hasOwn(ACTOR_CONTRACT,mode))throw new RangeError('Actor mode must be desktop or mobile');return ACTOR_CONTRACT[mode];}
function throwIfAborted(signal){if(signal?.aborted)throw signal.reason??new DOMException('Actor load cancelled','AbortError');}
const sameSet=(actual,expected)=>actual.length===expected.length&&new Set(actual).size===actual.length&&expected.every(x=>actual.includes(x));
function arrayBufferOf(bytes){if(bytes instanceof ArrayBuffer)return bytes.slice(0);if(ArrayBuffer.isView(bytes))return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);throw new TypeError('Actor GLB bytes required');}
const DEFAULT_BASE = new URL('../rocketbox-converted/',import.meta.url);
export function actorAssetURL(mode,baseURL=DEFAULT_BASE){
  const contract=modeContract(mode),base=new URL(baseURL,import.meta.url);
  if(!['http:','https:','file:'].includes(base.protocol)||base.username||base.password||base.search||base.hash||!base.pathname.endsWith('/'))throw new TypeError('Actor asset base must be an uncredentialed directory URL');
  const runtimeURL=new URL(import.meta.url);
  // Prevent a local scene from silently hotlinking an arbitrary remote actor.
  if(runtimeURL.protocol==='http:'||runtimeURL.protocol==='https:'){
    if(base.origin!==runtimeURL.origin)throw new TypeError('Actor assets must use the runtime origin');
  }else if(base.protocol!=='file:'){
    throw new TypeError('Node-local actor assets must be file URLs');
  }
  return new URL(contract.filename,base);
}
function inspectGlbEnvelope(bytes,contract){
  const v=new DataView(bytes);if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.byteLength||v.getUint32(16,true)!==0x4e4f534a)throw new Error('Invalid GLB envelope');
  const n=v.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,n)));
  if(j.asset?.version!=='2.0'||j.buffers?.length!==1||j.buffers.some(b=>b.uri!==undefined)||j.images?.length!==7||j.textures?.length!==7||j.images.some(b=>b.uri!==undefined||!Number.isInteger(b.bufferView)||b.mimeType!=='image/webp'))throw new Error('Actor asset must contain seven self-contained WebP textures in glTF 2.0');
  if(!sameSet(j.animations?.map(c=>c.name)??[],contract.clipNames))throw new Error('Exact clip contract violated');
  if(!sameSet(j.nodes?.filter(n=>n.mesh!==undefined).map(n=>n.name)??[],contract.meshNames))throw new Error('Exact outfit contract violated');
  if(j.skins?.length!==1||j.skins[0].joints?.length!==contract.joints)throw new Error('Skin contract violated');
  const prims=j.meshes.flatMap(m=>m.primitives),count=field=>j.accessors[field]?.count??0;
  if(prims.some(p=>(p.mode??4)!==4))throw new Error('Only triangle actor geometry is supported');
  const triCount=prims.reduce((s,p)=>s+count(p.indices??p.attributes.POSITION)/3,0);
  const vertexCount=prims.reduce((s,p)=>s+count(p.attributes.POSITION),0);
  if(triCount!==contract.triangles||vertexCount!==contract.vertices)throw new Error('Geometry contract violated');
  if(j.meshes.some(m=>m.extras?.targetNames?.length!==contract.morphs))throw new Error('Facial morph contract violated');
  return j;
}
export async function verifyActorBytes(input,mode,{cryptoImpl=globalThis.crypto}={}){
  const contract=modeContract(mode),bytes=arrayBufferOf(input);
  if(bytes.byteLength!==contract.bytes)throw new Error('Actor byte length mismatch');
  if(!cryptoImpl?.subtle?.digest)throw new Error('SHA-256 unavailable');
  const digest=await cryptoImpl.subtle.digest('SHA-256',bytes);
  const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  if(hash!==contract.sha256)throw new Error('Actor SHA-256 mismatch');
  const json=inspectGlbEnvelope(bytes,contract);
  return {bytes,json,contract};
}
function disposeParsedScene(scene){
  if(!scene)return;
  const geometries=new Set(),materials=new Set(),textures=new Set(),images=new Set(),skeletons=new Set();
  scene.traverse(o=>{
    if(o.geometry)geometries.add(o.geometry);
    if(o.skeleton)skeletons.add(o.skeleton);
    for(const material of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){
      materials.add(material);
      for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
    }
  });
  for(const g of geometries)g.dispose();
  for(const s of skeletons)s.dispose?.(); // includes renderer-created bone texture, if any
  for(const m of materials)m.dispose();
  for(const t of textures){if(t.source?.data?.close)images.add(t.source.data);t.dispose();}
  // Each verified GLB is parsed independently; only its own image-bitmaps close.
  for(const i of images)i.close();
  scene.removeFromParent();
  scene.clear();
}
function inPlaceClip(clip,hips){
  const tracks=clip.tracks.map(t=>t.clone());
  const hipPosition=tracks.find(t=>t.name===hips.name+'.position');
  if(!hipPosition||hipPosition.getValueSize()!==3)throw new Error('Actor hips position track missing');
  // GLB Rig parent is unrotated Y-up; retain real vertical bob, but never
  // source clip horizontal displacement. Walk otherwise moves ~1.2m per loop.
  for(let i=0;i<hipPosition.values.length;i+=3){hipPosition.values[i]=hips.position.x;hipPosition.values[i+2]=hips.position.z;}
  return new AnimationClip(clip.name,clip.duration,tracks,clip.blendMode);
}
// The exact verified rig uses seven embedded texture sources. GLTFLoader can
// otherwise silently resolve an untextured mesh after a CSP fetch failure.
export function embeddedActorURL(raw,origin){const url=new URL(raw);if(url.protocol!=='blob:'||url.origin!==origin)throw new Error('External actor dependency refused');return url.href;}
export function assertActorTextureBindings(scene,dependencies,contract){
 const size=contract?.textureSize,valid=t=>t?.isTexture===true&&t.source?.data?.width===size&&t.source?.data?.height===size;
 if(!Number.isInteger(size)||dependencies?.length!==7||dependencies.some(t=>!valid(t)))throw new Error('Exact embedded actor texture decode refused');
 const dependenciesImages=new Set(dependencies.map(t=>t.source.data));if(dependenciesImages.size!==7)throw new Error('Exact embedded actor source texture count mismatch');
 const links={Body:['map','normalMap','roughnessMap','metalnessMap'],Hair:['map'],Outfit_original:['map','normalMap','roughnessMap','metalnessMap'],Skin_original:['map','normalMap','roughnessMap','metalnessMap']},seen=new Set(),bound=new Set(),baseColors=new Map();
 scene.traverse(o=>{if(!o.isSkinnedMesh)return;const props=links[o.name],m=o.material;if(!props||seen.has(o.name)||!m||Array.isArray(m))throw new Error('Exact actor material binding mismatch');seen.add(o.name);
  for(const key of props){const t=m[key];if(!valid(t)||!dependenciesImages.has(t.source.data))throw new Error('Missing or unbound actor texture: '+o.name+'.'+key);bound.add(t.source.data);}
  if(props.length>1&&m.roughnessMap.source.data!==m.metalnessMap.source.data)throw new Error('Actor packed roughness/metalness source mismatch');baseColors.set(o.name,m.map.source.data);
 });
 if(seen.size!==4||bound.size!==7||new Set(baseColors.values()).size!==3||baseColors.get('Outfit_original')!==baseColors.get('Skin_original'))throw new Error('Exact actor source/mesh texture binding mismatch');
 return Object.freeze({textureSources:bound.size,skinnedMeshes:seen.size,textureSize:size,baseColorSources:new Set(baseColors.values()).size});
}
function checkScene(gltf,contract,dependencies){
 const textureBindings=assertActorTextureBindings(gltf.scene,dependencies,contract);
  if(!gltf?.scene||!sameSet(gltf.animations?.map(a=>a.name)??[],contract.clipNames))throw new Error('Parsed actor clip contract violated');
  const hips=gltf.scene.getObjectByName('mixamorigHips');
  if(!hips?.isBone||hips.parent?.name!=='Rig'||Math.abs(hips.parent.quaternion.w-1)>1e-6||hips.parent.position.length()>1e-6)throw new Error('Actor rig alignment contract violated');
  const skinNames=[],textures=new Set();let bones;
  gltf.scene.traverse(o=>{
    if(!o.isSkinnedMesh)return;skinNames.push(o.name);
    if(o.skeleton.bones.length!==contract.joints)throw new Error('Actor skin joint count mismatch');
    if(o.morphTargetInfluences?.length!==contract.morphs)throw new Error('Actor morph count mismatch');
    if(!bones)bones=o.skeleton;
    for(const m of Array.isArray(o.material)?o.material:[o.material])for(const v of Object.values(m))if(v?.isTexture)textures.add(v);
  });
  // Multi-primitive glTF nodes can import as multiple mesh children. In this
  // asset every selected mesh has one primitive, explicit names are expected.
  if(!sameSet(skinNames,contract.meshNames))throw new Error('Actor mesh contract violated');
  for(const t of textures){const im=t.source?.data;if(!im||im.width!==contract.textureSize||im.height!==contract.textureSize)throw new Error('Actor texture dimensions mismatch');}
  return {hips,textureBindings};
}
export async function createActorRuntimeFromBytes(input,mode,{signal,cryptoImpl=globalThis.crypto}={}){
  throwIfAborted(signal);const verified=await verifyActorBytes(input,mode,{cryptoImpl});throwIfAborted(signal);
  // No external URI is permitted by verified envelope; parseAsync decodes the
  // embedded WebP textures in the caller's browser. No renderer is created here.
  const origin=globalThis.location?.origin;if(!origin||origin==='null')throw new Error('Actor embedded browser origin required');
  const manager=new LoadingManager();manager.setURLModifier(u=>embeddedActorURL(u,origin));
  const gltf=await new GLTFLoader(manager).parseAsync(verified.bytes,'');
  try{
    throwIfAborted(signal);
    const dependencies=await gltf.parser.getDependencies('texture');throwIfAborted(signal);
    const {hips,textureBindings}=checkScene(gltf,verified.contract,dependencies),simScene=gltf.scene;
    const anchor=new Group();anchor.name='xartists-fictional-visitor-anchor';anchor.add(simScene);
    const mixer=new AnimationMixer(simScene),clips=new Map(),actions=new Map();
    for(const name of activeClips){
      const source=gltf.animations.find(a=>a.name===name);const clip=inPlaceClip(source,hips);
      clips.set(name,clip);actions.set(name,mixer.clipAction(clip));
    }
    let state=null,current=null,disposed=false;
    const assertLive=()=>{if(disposed)throw new Error('Actor runtime disposed');};
    function select(name,{fadeSeconds=.22,restart=false}={}){
      assertLive();if(!activeClips.includes(name))throw new RangeError('Unsupported actor action');
      if(!Number.isFinite(fadeSeconds)||fadeSeconds<0||fadeSeconds>1)throw new RangeError('Invalid fade duration');
      if(state===name&&!restart)return false;
      const next=actions.get(name),prev=current;
      // Drop stale actions from rapid state changes before blending the two
      // current states; otherwise an earlier fade may continue contributing.
      for(const action of actions.values())if(action!==prev&&action!==next)action.stop();
      next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1);
      next.setLoop(name==='Wave'?LoopOnce:LoopRepeat,name==='Wave'?1:Infinity);next.clampWhenFinished=false;
      if(prev&&prev!==next){if(fadeSeconds>0){next.play().crossFadeFrom(prev,fadeSeconds,false);}else{prev.stop();next.play();}}
      else next.play();
      current=next;state=name;return true;
    }
    const onFinished=(e)=>{if(!disposed&&state==='Wave'&&e.action===current)select('Idle',{fadeSeconds:.15});};
    mixer.addEventListener('finished',onFinished);
    function locomotion(acceptedMetersPerSecond){
      assertLive();if(!Number.isFinite(acceptedMetersPerSecond)||acceptedMetersPerSecond<0)throw new TypeError('Actual accepted speed required');
      // Stationary frame updates must not cancel an active conversation/wave.
      // Moving away or explicit scene close can end it.
      if(acceptedMetersPerSecond<=.16&&(state==='Talk'||state==='Wave'))return state;
      const desired=acceptedMetersPerSecond>.16?'Walk':'Idle';select(desired);if(desired==='Walk')current.setEffectiveTimeScale(Math.max(.45,Math.min(1.8,acceptedMetersPerSecond/ACTOR_VISUAL_LIMITS.nominalWalkMetersPerSecond)));
      return desired;
    }
    function interact({kind,confirmed=false,distanceMeters}={}){
      assertLive();if(confirmed!==true||!Number.isFinite(distanceMeters)||distanceMeters<0||distanceMeters>ACTOR_VISUAL_LIMITS.conversationRangeMeters||!['Talk','Wave'].includes(kind))return false;
      return select(kind);
    }
    function endInteraction(){assertLive();return state==='Talk'||state==='Wave'?select('Idle'):false;}
    function update(deltaSeconds){
      assertLive();if(!Number.isFinite(deltaSeconds)||deltaSeconds<0)throw new TypeError('Finite nonnegative delta seconds required');
      mixer.update(Math.min(deltaSeconds,.25));
    }
    function dispose(){
      if(disposed)return false;disposed=true;mixer.removeEventListener('finished',onFinished);mixer.stopAllAction();mixer.uncacheRoot(simScene);actions.clear();clips.clear();
      disposeParsedScene(simScene);anchor.removeFromParent();anchor.clear();state=null;current=null;return true;
    }
    select('Idle',{fadeSeconds:0});mixer.update(0);
    return Object.freeze({anchor,mode,contract:verified.contract,textureBindings,credits:ACTOR_CREDITS,limits:ACTOR_VISUAL_LIMITS,get state(){return state;},get disposed(){return disposed;},select,locomotion,interact,endInteraction,update,dispose});
  }catch(e){disposeParsedScene(gltf.scene);throw e;}
}
export async function loadActorRuntime({mode='mobile',assetBaseURL=DEFAULT_BASE,signal,fetchImpl=globalThis.fetch,cryptoImpl=globalThis.crypto}={}){
  const url=actorAssetURL(mode,assetBaseURL);throwIfAborted(signal);
  const response=await fetchImpl(url,{method:'GET',credentials:'omit',mode:'same-origin',redirect:'error',signal});
  if(!response?.ok)throw new Error('Actor GLB request failed');
  // Avoid trusting compressed wire Content-Length; exact decoded bytes + hash
  // are the actual asset gate. No fallback to a network provider.
  return createActorRuntimeFromBytes(await response.arrayBuffer(),mode,{signal,cryptoImpl});
}
