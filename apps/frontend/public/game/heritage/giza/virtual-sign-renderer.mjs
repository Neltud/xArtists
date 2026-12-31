import * as THREE from 'three';
import {planDirectionalSigns,signVisibleFromPlayer,signFootprintClear,SIGN_WIDTH,SIGN_HEIGHT} from './directional-signs.mjs';
// Original contemporary in-game panels, not historical signs or real access guidance.
export function createVirtualSigns({scene,ground,blocked,obstacles=[],mobile=false,translate=x=>x}={}){
 const group=new THREE.Group();group.name='Signalétique virtuelle · route validée';scene.add(group);let lastRoute=null,lastPlayer=null,lastLabel=null,lastFocus=null;
 function clear(){for(const obj of [...group.children]){if(obj.material?.map)obj.material.map.dispose();obj.material?.dispose();obj.geometry?.dispose();obj.removeFromParent();}}
 function refreshVisibility(player,focusTarget){let visibleCount=0;for(const sign of group.children){const posed={x:sign.position.x,z:sign.position.z,yaw:sign.rotation.y};sign.visible=signVisibleFromPlayer(posed,player,focusTarget)&&signFootprintClear(posed,{ground,blocked,obstacles});if(sign.visible)visibleCount++}return visibleCount}
 function update(route,player,label,visible=true,focusTarget=null){if(!visible||!route){group.visible=false;return 0;}group.visible=true;
  const sameFocus=lastFocus===null&&focusTarget===null||lastFocus&&focusTarget&&lastFocus.x===focusTarget.x&&lastFocus.z===focusTarget.z;
  if(lastRoute===route&&lastLabel===label&&sameFocus&&lastPlayer&&Math.hypot(player.x-lastPlayer.x,player.z-lastPlayer.z)<5)return refreshVisibility(player,focusTarget);
  lastRoute=route;lastLabel=label;lastPlayer={...player};lastFocus=focusTarget?{...focusTarget}:null;clear();const rows=planDirectionalSigns(route,player,{ground,blocked,obstacles,focusTarget,maxSigns:mobile?2:3});
  for(const s of rows){const c=document.createElement('canvas');c.width=mobile?512:1024;c.height=mobile?192:384;const p=c.getContext('2d');const w=c.width,h=c.height;
   p.fillStyle='#192e36';p.fillRect(0,0,w,h);p.strokeStyle='#e6d4a9';p.lineWidth=w*.015;p.strokeRect(w*.012,w*.012,w*.976,h-w*.024);p.fillStyle='#6be9ff';p.font='bold '+Math.round(w*.16)+'px system-ui';p.textAlign='left';p.textBaseline='middle';p.fillText(s.arrow,w*.05,h*.48);p.fillStyle='#fff7e2';p.font='bold '+Math.round(w*.085)+'px system-ui';p.fillText(label.slice(0,25),w*.26,h*.39,w*.68);p.fillStyle='#f0d7a1';p.font='600 '+Math.round(w*.048)+'px system-ui';p.fillText(s.meters+' m  ·  '+translate('Guidage virtuel'),w*.26,h*.74,w*.68);
   const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;const mat=new THREE.MeshBasicMaterial({map:tex,side:THREE.FrontSide});const mesh=new THREE.Mesh(new THREE.PlaneGeometry(SIGN_WIDTH,SIGN_HEIGHT),mat);mesh.name='virtual-direction-sign';mesh.position.set(s.x,s.y+1.55,s.z);mesh.rotation.y=s.yaw;group.add(mesh);
  }
  return refreshVisibility(player,focusTarget);
 }
 return Object.freeze({group,update,dispose(){clear();group.removeFromParent()}});
}
