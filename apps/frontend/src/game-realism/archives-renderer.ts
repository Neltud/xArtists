// Proposed bundled WebGL2 vertical slice. Not a game entry or published feature.
// Keep the existing game as the sole collision/input/interaction authority.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

type Manifest={schema:1;sourceSha256:string;sha256:string;bytes:number;triangles:number;estimatedGpuTextureBytes:number;qa:string};
type MeshFrame={positions:Float32Array;normals:Float32Array;colors:Float32Array};
type Frame={view:Float32Array;projection:Float32Array;actor?:MeshFrame;portals?:MeshFrame;floor?:MeshFrame};
const SOURCE='b12838894470b5f41e7e87178ae491edf436f6f5ea0d6a67ccdffb6ba1a70f24';
const MAX=16*1024*1024;

function checkedDocument(data:ArrayBuffer){
 const view=new DataView(data);
 if(data.byteLength<20||data.byteLength>MAX||view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==data.byteLength||view.getUint32(16,true)!==0x4e4f534a)throw Error('invalid GLB');
 const size=view.getUint32(12,true);
 if(size<2||size>data.byteLength-20)throw Error('invalid JSON chunk');
 const json=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,size)));
 if([...(json.buffers??[]),...(json.images??[])].some(x=>'uri' in x))throw Error('GLB references external resources');
 if((json.extensionsRequired??[]).some((x:string)=>!['KHR_materials_emissive_strength','KHR_materials_ior','KHR_materials_specular','KHR_materials_clearcoat','KHR_materials_transmission','KHR_materials_volume'].includes(x)))throw Error('unsupported GLB extension');
 let triangles=0;
 for(const mesh of json.meshes??[])for(const primitive of mesh.primitives??[]){
  if(primitive.mode!==undefined&&primitive.mode!==4)throw Error('non triangle primitive');
  const count=json.accessors?.[primitive.indices??primitive.attributes?.POSITION]?.count;
  if(!Number.isSafeInteger(count)||count<0||count%3)throw Error('bad triangle count');
  triangles+=count/3;
 }
 if(triangles>110000||triangles<1)throw Error('triangle budget');
 return {triangles,albedo:(json.materials??[]).filter((m:any)=>m.pbrMetallicRoughness?.baseColorTexture).length,normal:(json.materials??[]).filter((m:any)=>m.normalTexture).length};
}
async function loadAsset(url:URL,m:Manifest,signal:AbortSignal){
 if(url.origin!==location.origin||url.protocol!==location.protocol||m.schema!==1||m.sourceSha256!==SOURCE||!Number.isSafeInteger(m.bytes)||m.bytes>MAX||m.estimatedGpuTextureBytes>96*1024*1024)throw Error('manifest rejected');
 const response=await fetch(url,{signal,credentials:'same-origin',redirect:'error'});
 if(!response.ok||!response.body)throw Error('GLB unavailable');
 const reader=response.body.getReader(), chunks:Uint8Array[]=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX||total>m.bytes)throw Error('GLB length exceeded');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}
 if(total!==m.bytes)throw Error('GLB length mismatch');
 const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
 const expected=checkedDocument(bytes.buffer);
 if(hash!==m.sha256||expected.triangles!==m.triangles||expected.albedo<1||expected.normal<1)throw Error('GLB identity mismatch');
 // No URI may be resolved through the loader manager.
 const manager=new THREE.LoadingManager();
 manager.setURLModifier(u=>{if(u.startsWith('blob:'))return u;throw Error('external glTF URI forbidden');});
 // The game intentionally forbids blob: URL fetches in CSP. Decode only
 // authenticated embedded PNG bytes in memory; no URI or CSP change.
 const loader=new GLTFLoader(manager), ownedTextures=new Set<THREE.Texture>();
 const filters:Record<number,THREE.MinificationTextureFilter>={9728:THREE.NearestFilter,9729:THREE.LinearFilter,9984:THREE.NearestMipmapNearestFilter,9985:THREE.LinearMipmapNearestFilter,9986:THREE.NearestMipmapLinearFilter,9987:THREE.LinearMipmapLinearFilter};
 const wraps:Record<number,THREE.Wrapping>={33071:THREE.ClampToEdgeWrapping,33648:THREE.MirroredRepeatWrapping,10497:THREE.RepeatWrapping};
 let decodedBytes=0;
 loader.register(parser=>({name:'XA_embedded_png',async loadTexture(index){
  const def=parser.json.textures?.[index],src=parser.json.images?.[def?.source],sampler=parser.json.samplers?.[def?.sampler]??{};
  if(!src||src.mimeType!=='image/png'||!Number.isSafeInteger(src.bufferView)||src.uri!==undefined)throw Error('embedded PNG required');
  const data:ArrayBuffer=await parser.getDependency('bufferView',src.bufferView);
  if(data.byteLength<24||data.byteLength>MAX)throw Error('PNG buffer size');
  const header=new DataView(data);
  if(header.getUint32(0)!==0x89504e47||header.getUint32(4)!==0x0d0a1a0a||header.getUint32(12)!==0x49484452)throw Error('PNG header');
  const w=header.getUint32(16),h=header.getUint32(20);
  decodedBytes+=Math.ceil(w*h*4*4/3);
  if(w<1||h<1||w>512||h>512||decodedBytes>96*1024*1024)throw Error('PNG pixel budget');
  const bitmap=await createImageBitmap(new Blob([data],{type:'image/png'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  if(bitmap.width!==w||bitmap.height!==h){bitmap.close();throw Error('PNG dimensions changed');}
  const tex=new THREE.Texture(bitmap);tex.flipY=false;tex.name=def.name??src.name??'';
  tex.magFilter=sampler.magFilter===9728?THREE.NearestFilter:THREE.LinearFilter;
  tex.minFilter=filters[sampler.minFilter]??THREE.LinearMipmapLinearFilter;
  tex.wrapS=wraps[sampler.wrapS]??THREE.RepeatWrapping;tex.wrapT=wraps[sampler.wrapT]??THREE.RepeatWrapping;
  tex.generateMipmaps=tex.minFilter!==THREE.NearestFilter&&tex.minFilter!==THREE.LinearFilter;
  tex.needsUpdate=true;ownedTextures.add(tex);parser.associations.set(tex,{textures:index});
  return tex;
 }}));
 let gltf;
 try{gltf=await loader.parseAsync(bytes.buffer,'');}catch(e){ownedTextures.forEach(t=>{t.dispose();if(t.image instanceof ImageBitmap)t.image.close();});throw e;}
 const materials=new Set<THREE.MeshStandardMaterial>();
 gltf.scene.traverse(o=>{if(o instanceof THREE.Mesh)for(const mat of Array.isArray(o.material)?o.material:[o.material])if(mat instanceof THREE.MeshStandardMaterial)materials.add(mat);});
 const loaded=(t:THREE.Texture|null)=>Boolean(t?.image&&t.image.width>0&&t.image.height>0);
 const albedo=[...materials].filter(m=>loaded(m.map)).length,normal=[...materials].filter(m=>loaded(m.normalMap)).length;
 if(albedo<expected.albedo||normal<expected.normal){clean(gltf.scene);throw Error('required PBR textures did not decode');}
 return gltf;
}
function clean(root:THREE.Object3D){
 const textures=new Set<THREE.Texture>(), materials=new Set<THREE.Material>(), geometries=new Set<THREE.BufferGeometry>();
 root.traverse(obj=>{if(obj instanceof THREE.Mesh){geometries.add(obj.geometry);for(const mat of Array.isArray(obj.material)?obj.material:[obj.material]){materials.add(mat);for(const value of Object.values(mat))if(value instanceof THREE.Texture)textures.add(value);}}});
 const bitmaps=new Set<ImageBitmap>();textures.forEach(t=>{if(typeof ImageBitmap!=='undefined'&&t.image instanceof ImageBitmap)bitmaps.add(t.image);t.dispose();});bitmaps.forEach(b=>b.close());materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());
}
// Source graph colors, linear, from authenticated original create_archive.py.
// Only below-black atlas holes are filled, not valid shaded/baked pixels.
const missingAtlasColors:Record<string,[number,number,number]>={
 'Weathered ivory limestone.001':[.52,.39,.255],
 'Patinated brass.001':[.43,.23,.073],
 'Gilt brass.001':[.7,.44,.12]
};
function repairMissingAtlas(mat:THREE.Material){
 if(!(mat instanceof THREE.MeshStandardMaterial)||!mat.map)return;
 const color=missingAtlasColors[mat.name];if(!color)return;
 mat.onBeforeCompile=shader=>{
  shader.uniforms.xaMissingAtlas={value:new THREE.Vector3(...color)};
  shader.fragmentShader='uniform vec3 xaMissingAtlas;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
#ifdef USE_MAP
 vec4 sampledDiffuseColor=texture2D(map,vMapUv);
 float validAtlas=smoothstep(.0005,.008,max(max(sampledDiffuseColor.r,sampledDiffuseColor.g),sampledDiffuseColor.b));
 sampledDiffuseColor.rgb=mix(xaMissingAtlas,sampledDiffuseColor.rgb,validAtlas);
 diffuseColor*=sampledDiffuseColor;
#endif
 `);
 };
 mat.customProgramCacheKey=()=> 'XA_missing_atlas_v1';
}
function bridge(mesh:THREE.Mesh,frame?:MeshFrame){
 if(!frame){mesh.visible=false;return;}
 const {positions,normals,colors}=frame;
 if(positions.length!==normals.length||positions.length!==colors.length||positions.length%9||positions.length>300000){mesh.visible=false;return;}
 // Reuse dynamic buffers at equal vertex count. Source color conversion is
 // calibrated in adapter before feeding linear RGB to this bridge.
 for(const [name,array] of [['position',positions],['normal',normals],['color',colors]] as const){
  const old=mesh.geometry.getAttribute(name);
  if(old&&old.array.length===array.length){(old.array as Float32Array).set(array);old.needsUpdate=true;}
  else mesh.geometry.setAttribute(name,new THREE.BufferAttribute(array.slice(),3).setUsage(THREE.DynamicDrawUsage));
 }
 mesh.geometry.computeBoundingSphere();mesh.visible=true;
}
export async function createArchivesRenderer(canvas:HTMLCanvasElement,url:URL,manifest:Manifest,signal:AbortSignal,onLoss:()=>void){
 const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
 if(!context)throw Error('WebGL2 unavailable');
 const renderer=new THREE.WebGLRenderer({canvas,context});
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x101018);
 const camera=new THREE.Camera();
 const environment=new RoomEnvironment();const pmrem=new THREE.PMREMGenerator(renderer);
 const envTexture=pmrem.fromScene(environment,0.04);scene.environment=envTexture.texture;
 // Neutral provisional procedural light probe, NOT a measured HDRI/lightmap.
 scene.environmentIntensity=0.90;scene.add(new THREE.HemisphereLight(0xffeed9,0xb6aea1,.60));
 // Source chandeliers are warm and distributed; use inexpensive point fill.
 for(const z of [5.22,0,-5.22,-9.57]){const fill=new THREE.PointLight(0xffdfb4,32,12,2);fill.position.set(0,5.55,z);scene.add(fill);}
 const lamp=new THREE.SpotLight(0xffe6c6,65,26,Math.PI/4,.7,2);lamp.position.set(0,8,2);lamp.target.position.set(0,1.1,-3);lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);lamp.shadow.bias=-.0002;lamp.shadow.normalBias=.017;lamp.shadow.intensity=.65;scene.add(lamp,lamp.target);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
 const actor=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7}));
 const portals=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55}));
 const floor=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({color:new THREE.Color(.37,.32,.27),roughness:.24,metalness:0}));
 floor.visible=actor.visible=portals.visible=false;actor.castShadow=true;portals.castShadow=true;floor.receiveShadow=true;scene.add(actor,portals,floor);
 let model:THREE.Group|undefined,disposed=false;
 const loss=(e:Event)=>{e.preventDefault();onLoss();};canvas.addEventListener('webglcontextlost',loss);
 const dispose=()=>{if(disposed)return;disposed=true;canvas.removeEventListener('webglcontextlost',loss);clean(scene);environment.dispose();envTexture.dispose();pmrem.dispose();renderer.dispose();renderer.forceContextLoss();};
 try{
  model=(await loadAsset(url,manifest,signal)).scene;
  if(signal.aborted){clean(model);throw Error('aborted');}
  model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material])repairMissingAtlas(m);}});
  scene.add(model);
 }catch(e){dispose();throw e;}
 return {
  resize(w:number,h:number,dpr:number){renderer.setPixelRatio(Math.min(1.5,dpr));renderer.setSize(w,h,false);},
  render(f:Frame){if(disposed)return;camera.matrixAutoUpdate=false;camera.matrixWorldAutoUpdate=false;camera.matrixWorldInverse.fromArray(f.view);camera.matrixWorld.copy(camera.matrixWorldInverse).invert();camera.projectionMatrix.fromArray(f.projection);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();bridge(actor,f.actor);bridge(portals,f.portals);bridge(floor,f.floor);renderer.render(scene,camera);},
  stats(){return {...renderer.info.render};},dispose
 };
}
