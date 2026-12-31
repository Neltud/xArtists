// Optional controls for projected service pages. No synthetic keyboard input.
export function scrollPage(doc,direction) {
 const root=doc?.scrollingElement;
 if(!root || ![-1,0,1].includes(direction))return false;
 const limit=root.scrollHeight-root.clientHeight;
 if(limit<=0)return false;
 root.scrollTop=direction===0?0:Math.min(limit,Math.max(0,root.scrollTop+direction*root.clientHeight*.82));
 return true;
}
export function attachRoomControls(brake,bar,frame,expand){
 const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b};
 const run=button('Course continue',()=>run.setAttribute('aria-pressed',String(!enabled())));
 const enabled=()=>run.getAttribute('aria-pressed')==='true';
 run.setAttribute('aria-pressed','false');brake.after(run);
 run.addEventListener('click',()=>{run.textContent=enabled()?'Course continue ✓':'Course continue'});
 const status=document.createElement('span');status.setAttribute('role','status');
 for(const [label,step] of [['↑ Page',-1],['↓ Page',1],['Début',0]]){
  bar.append(button(label,()=>{
   let ok=false;
   try{ok=scrollPage(frame.contentDocument,step)}catch{}
   status.textContent=ok?'':'Défilement direct indisponible. Utilisez la vue agrandie.';
   if(!ok)expand.focus();
  }));
 }
 bar.append(status);frame.addEventListener('load',()=>status.textContent='');
 return {enabled,update(driving){run.hidden=driving||brake.hidden;if(driving&&enabled()){run.setAttribute('aria-pressed','false');run.textContent='Course continue'}}};
}
// Overhead profiles keep the floor, exits and wall terminals clear.
export function addVault(mesh,room,finish,kind){
 const {width:w,depth:d,height:h}=room;
 if(![w,d,h].every(Number.isFinite)||h<3.6||w<4||d<4)return;
 const rib=(x,y,z,a,b,c,lit=false)=>mesh.box(x,h-y,z,a,b,c,lit?finish.light:finish.trim);
 for(let i=-2;i<=2;i++){
  const z=i*d*.17;
  if(kind===0){ // stepped arch
   for(let j=-4;j<=4;j++)rib(j*w*.105,.16+.038*j*j,z,w*.106,.12,.19,j===0);
  }else if(kind===1){ // coffers
   rib(0,.27,z,w*.96,.16,.16);rib(i*w*.17,.26,0,.14,.15,d*.95,i===0);
  }else if(kind===2){ // suspended luminous fins
   rib(i*w*.18,.42,0,.16,.36,d*.86);rib(i*w*.18,.45,0,.11,.03,d*.83,true);
  }else if(kind===3){ // concentric square lantern
   const f=.17+(i+2)*.145;
   for(const sign of [-1,1]){rib(0,.52-f*.4,sign*d*f/2,w*f,.08,.08,i===-2);rib(sign*w*f/2,.52-f*.4,0,.08,.08,d*f,i===-2)}
  }else{ // staggered suspended baffles
   rib(i%2?w*.11:-w*.11,.5,z,w*.69,.42,.3);rib(0,.54,z,w*.44,.04,.12,true);
  }
 }
}
