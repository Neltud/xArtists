import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export function landscape(scene,andes,layout){
 let seed=andes?311:907;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 scene.background=new T.Color(andes?0x9ecbd6:0xffcf95);
 scene.fog=new T.FogExp2(scene.background,andes?.009:.0075);
 scene.add(new T.HemisphereLight(0xfff9ed,andes?0x626449:0x985e41,1.55));
 const sun=new T.DirectionalLight(andes?0xffebc7:0xffd392,3.2);
 sun.position.set(-38,andes?51:29,27);
 sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:.1,far:170});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.mapSize.set(2048,2048);
 sun.shadow.normalBias=.035;
 scene.add(sun);
 const sky=new T.Mesh(new T.SphereGeometry(290,48,32),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{horizon:{value:scene.background},zenith:{value:new T.Color(andes?0x19538a:0x377098)}},
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 v;uniform vec3 horizon,zenith;
  void main(){vec3 d=normalize(v);float h=smoothstep(.0,.68,d.y);
   vec3 col=mix(horizon,zenith,h);
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 }));
 scene.add(sky);
 const lamp=new T.PointLight(0xffaf52,25,10,2);
 lamp.position.set(-5.7,3.6,-19.6);scene.add(lamp);
 const east=lamp.clone();east.position.x=5.7;scene.add(east);
 const grain=new Uint8Array(256*256*4);
 for(let i=0;i<grain.length;i+=4){
  const x=(i/4)%256,y=Math.floor(i/1024);
  const bands=Math.sin(y*.14726+1.8*Math.sin(x*.02454)+Math.sin(y*.09817));
  const fleck=random();
  const n=Math.min(255,168+64*fleck+15*bands+9*Math.sin(x*.09817+y*.12272)-(fleck<.04?68:0));
  grain.set([n,n,n,255],i);
 }
 const map=new T.DataTexture(grain,256,256);
 map.wrapS=map.wrapT=T.RepeatWrapping;
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
 const floorMap=map.clone();floorMap.repeat.set(28,28);floorMap.needsUpdate=true;
 const ground=new T.Mesh(new T.PlaneGeometry(230,230),new T.MeshStandardMaterial({
  color:andes?0x899052:0xd9ab72,map:floorMap,bumpMap:floorMap,bumpScale:.025
 }));
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
 seed=layout.seed;
 const {masonry,grass,peaks,trunks,leaves}=layout;
 function batch(rows,geometry,rough,shadow){
  const material=new T.MeshStandardMaterial(rough?{map,bumpMap:map,bumpScale:.055,roughness:.96}:{flatShading:true});
  const group=new T.InstancedMesh(geometry,material,rows.length);
  const obj=new T.Object3D();
  rows.forEach(([x,y,z,w,h,d,c,rot=0,tilt=0],i)=>{
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,rot,tilt);obj.updateMatrix();
   group.setMatrixAt(i,obj.matrix);group.setColorAt(i,new T.Color(c).multiplyScalar(.68+random()*.48));
  });
  group.castShadow=shadow;group.receiveShadow=true;scene.add(group);
 }
 batch(masonry,new RoundedBoxGeometry(1,1,1,1,.038),true,true);
 batch(layout.plants,new T.ConeGeometry(1,1,5),false,true);
 batch(grass,new T.ConeGeometry(1,1,3),false,false);
 batch(peaks,new T.DodecahedronGeometry(1,0),false,false);
 batch(trunks,new T.CylinderGeometry(.65,1,1,6),false,true);
 batch(leaves,new T.IcosahedronGeometry(1,0),false,true);
}
