import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
// Original architecture ornaments; source geometry, no third-party trade dress.
export function roundedGeometry(w,h,d,r=.04){return new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/3,h/3,d/3))}
export function addPremiumArchitecture(root,materials,box){
 const colors={cream:new THREE.MeshStandardMaterial({color:0xc8bcaa,roughness:.88}),dark:new THREE.MeshStandardMaterial({color:0x39332d,roughness:.51}),bronze:new THREE.MeshStandardMaterial({color:0xa78a60,metalness:.63,roughness:.34}),soft:new THREE.MeshBasicMaterial({color:0xffe6bd,toneMapped:false}),felt:new THREE.MeshStandardMaterial({color:0x35312c,roughness:1}),ivory:new THREE.MeshStandardMaterial({color:0xeee2cb,roughness:.86})};
 const decor=new THREE.Group();decor.name='premium-room-architecture';root.add(decor);
 const round=(id,x,y,z,w,h,d,mat,r=.04)=>{const a=new THREE.Mesh(roundedGeometry(w,h,d,r),mat);a.name=id;a.position.set(x,y,z);a.receiveShadow=true;decor.add(a);return a};
 const flat=(id,x,y,z,w,h,d,mat)=>box(id,x,y,z,w,h,d,mat,false,decor);
 // Deep perimeter ceiling cornice and one articulated central recessed coffer.
 for(const side of [-1,1]){
  round('ceiling-cornice',side*6.70,4.55,0,1.58,.22,25.72,colors.cream);
  flat('coffer-light-channel',side*5.87,4.57,0,.08,.08,25.56,colors.dark);
  flat('hidden-warm-cove',side*5.79,4.61,0,.067,.024,25.44,colors.soft);
  flat('fine-bronze-cornice',side*5.96,4.43,0,.035,.035,25.57,colors.bronze);
  // Overlaid cream inset wall panels, leaving original rail movement envelopes untouched.
  for(const z of [-8.35,-4.18,0,4.18,8.35]){
   round('side-architectural-pier',side*8.81,2.38,z,.15,4.28,.22,colors.cream);
   flat('side-pier-bronze-inset',side*8.72,2.38,z,.018,3.8,.035,colors.bronze);
  }
  // Slim precise skirting and upper panel border.
  round('wall-skirt-cap',side*8.82,.29,0,.12,.06,25.6,colors.dark);
  flat('wall-trim-bronze',side*8.74,.34,0,.025,.02,25.6,colors.bronze);
 }
 for(const z of [-10.2,-5.1,0,5.1,10.2]){
  round('coffer-end-batten',0,4.67,z,11.44,.14,.24,colors.cream);
  flat('coffer-batten-bronze',0,4.585,z,11.40,.018,.036,colors.bronze);
  // Small recessed ceiling downlights rather than floating solid bright bars.
  for(const x of [-3.75,3.75]){
   const housing=new THREE.Mesh(new THREE.CylinderGeometry(.135,.135,.04,24),colors.dark);housing.name='recessed-light-trim';housing.position.set(x,4.687,z+1.6);decor.add(housing);
   const inner=new THREE.Mesh(new THREE.CylinderGeometry(.095,.095,.009,24),colors.soft);inner.name='warm-light-aperture';inner.position.set(x,4.661,z+1.6);decor.add(inner);
  }
 }
 // Framed rear pilasters; visual architecture stays behind original salon planes.
 for(const x of [-7.58,-.36,.36,7.58]){
  round('rear-architrave-pilaster',x,2.37,-8.51,.21,4.18,.16,colors.cream);
  flat('rear-pilaster-bronze',x,2.38,-8.415,.028,3.67,.019,colors.bronze);
 }
 // Quiet, original velvet showcase interiors. No fake object or offer of sale.
 for(const x of [-3.55,3.55]){
  round('showcase-velvet-insert',x,.942,1.5,1.92,.025,1.22,colors.felt,.02);
  flat('showcase-edge-bronze-front',x,.961,2.145,1.97,.018,.027,colors.bronze);
  flat('showcase-edge-bronze-back',x,.961,.855,1.97,.018,.027,colors.bronze);
  round('showcase-top-front-cap',x,1.864,2.2,2.13,.052,.045,colors.bronze,.012);
  round('showcase-top-back-cap',x,1.864,.8,2.13,.052,.045,colors.bronze,.012);
  for(const xx of [x-1.05,x+1.05])round('showcase-top-side-cap',xx,1.864,1.5,.045,.052,1.40,colors.bronze,.012);
 }
 // Original selected-work podium, inset top and narrow floor reveal.
 round('podium-top-inset',0,.967,-2.8,2.56,.035,2.56,colors.felt,.018);
 round('podium-toekick',0,.08,-2.8,2.65,.10,2.65,colors.dark,.035);
 return {decor,colors};
}
