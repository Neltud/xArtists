import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export function landscape(scene,andes){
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
 const grain=new Uint8Array(256*256*4);
 for(let i=0;i<grain.length;i+=4){
  const n=165+90*random();grain.set([n,n,n,255],i);
 }
 const map=new T.DataTexture(grain,256,256);
 map.wrapS=map.wrapT=T.RepeatWrapping;
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
 const floorMap=map.clone();floorMap.repeat.set(28,28);floorMap.needsUpdate=true;
 const ground=new T.Mesh(new T.PlaneGeometry(230,230),new T.MeshStandardMaterial({
  color:andes?0x899052:0xd9ab72,map:floorMap,bumpMap:floorMap,bumpScale:.025
 }));
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
 const masonry=[],grass=[],peaks=[],leaves=[],trunks=[];
 const stone=andes?0x928e80:0xb78a67;
 function block(x,y,z,w,h,d,color=stone,angle=0){
  masonry.push([x,y,z,w,h,d,color,angle]);
 }
 // The central promenade is clear of solid scenery throughout the playable bounds.
 for(let i=-13;i<14;i++)for(let j=-2;j<2;j++)
  block(j*1.65+.825,-.095,-i*1.65,1.62,.21+random()*.018,1.62,andes?0xa9a48c:0xdbb685);
 function pyramid(x,z,size,levels){
  for(let i=0;i<levels;i++){
   const w=size-3*i,y=i*2.35;
   block(x,y+1,z,w,2,w);
   block(x,y+2.12,z,w+.45,.26,w+.45,0x88573f);
   for(let j=0;j<4;j++)block(x,y+.3+j*.58,z+w/2+.92-j*.4,5,.61,1.9,0xc79973);
   for(let j=0;j<Math.floor(w/2);j++)block(x-w/2+1+j*2,y+1.62,z+w/2,1.94,.45,.22,0xddb78c);
  }
 }
 if(!andes){
  pyramid(0,-46,36,9);
  for(const sign of [-1,1])for(const z of [-14,6,26])pyramid(sign*26,z,16,4);
 }else{
  // Interlocking courses along three folded terraces.
  for(let tier=0;tier<3;tier++)for(let i=-4;i<4;i++){
   const a=i%2===0?1:-1,angle=Math.atan2(4*a,9);
   for(let row=0;row<3;row++){
    const count=row+3,w=Math.hypot(9,4)/count;
    for(let k=0;k<count;k++){
     const t=(k+.5)/count;
     block((i+t)*9,tier*3.75+row*1.25+.62,-24-tier*4+a*(2-t*4),
      w-.035,1.24,2.1,stone,angle);
    }
   }
  }
  for(const sign of [-1,1])for(let i=-8;i<=8;i++)for(let row=0;row<2;row++)
   block(sign*(17+Math.cos(i)),row*1.22+.61,i*2.6,2.1,1.21,2.62);
 }
 for(let i=0;i<96;i++){
  const a=i*2*Math.PI/96,r=79+random()*33,h=(andes?38:14)*(1+random());
  peaks.push([r*Math.cos(a),-2,r*Math.sin(a),20+random()*25,h,28,andes?0x4d635b:0x9b7058,a]);
 }
 for(let i=0;i<2200;i++){
  const x=(random()<.5?-1:1)*(3.6+random()*13),z=random()*41-20;
  grass.push([x,.07,z,.04+random()*.08,.14+random()*.32,.04,andes?0x9fa34e:0xb8a054,random()*6,random()-.5]);
 }
 for(let i=0;i<58;i++){
  const x=(random()<.5?-1:1)*(16+random()*18),z=random()*46-22,h=2+random()*5;
  trunks.push([x,h/2,z,.24,h,.24,0x664938]);
  for(let j=0;j<6;j++)leaves.push([x+random()*2-1,h+random()*2-1,z+random()*2-1,1.4,andes?2.4:1,1.4,andes?0x466344:0x65743c,random()*6]);
 }
 function batch(rows,geometry,rough,shadow){
  const material=new T.MeshStandardMaterial(rough?{map,bumpMap:map,bumpScale:.018,roughness:.96}:{flatShading:true});
  const group=new T.InstancedMesh(geometry,material,rows.length);
  const obj=new T.Object3D();
  rows.forEach(([x,y,z,w,h,d,c,rot=0,tilt=0],i)=>{
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,rot,tilt);obj.updateMatrix();
   group.setMatrixAt(i,obj.matrix);group.setColorAt(i,new T.Color(c).multiplyScalar(.68+random()*.48));
  });
  group.castShadow=shadow;group.receiveShadow=true;scene.add(group);
 }
 batch(masonry,new RoundedBoxGeometry(1,1,1,1,.038),true,true);
 batch(grass,new T.ConeGeometry(1,1,3),false,false);
 batch(peaks,new T.DodecahedronGeometry(1,0),false,false);
 batch(trunks,new T.CylinderGeometry(.65,1,1,6),false,true);
 batch(leaves,new T.IcosahedronGeometry(1,0),false,true);
}
