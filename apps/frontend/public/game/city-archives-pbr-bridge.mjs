// Opt-in isolated renderer; the game remains the only player/state authority.
export function archivePbrEligible({archive,stair,inspection,screen,wide,cutaway,nearDoor,low,cameraInside}){
 return archive&&cameraInside&&!stair&&!inspection&&!screen&&!wide&&!cutaway&&!nearDoor&&!low;
}
export function archiveMeshFrame(mesh,faceNormals){
 const positions=Float32Array.from(mesh.p), normals=new Float32Array(positions.length),colors=Float32Array.from(mesh.c);
 faceNormals(mesh.p,normals);
 for(const {start,normals:override} of mesh.normalOverrides??[])normals.set(override,start);
 for(let i=0;i<colors.length;i++){const c=Math.max(0,Math.min(1,colors[i]));colors[i]=c<=.04045?c/12.92:((c+.055)/1.055)**2.4;}
 if(positions.length>300000)throw Error('dynamic bridge mesh limit');
 return {positions,normals,colors};
}
export function createArchivesPbrBridge({world,overlay,enabled,documentRef=globalThis.document,fetcher=globalThis.fetch,importRenderer=()=>import('./realism/archives-renderer.mjs')}){
 let state='disabled',canvas,controller,renderer,width=0,height=0,epoch=0,closed=false;
 const setState=s=>{state=s;world.dataset.archivesPbr=s;};
 if(enabled)setState('idle');
 const hide=()=>{if(canvas)canvas.hidden=true;};
 const teardown=()=>{++epoch;controller?.abort();controller=undefined;renderer?.dispose();renderer=undefined;canvas?.remove();canvas=undefined;width=height=0;};
 const failed=(reason='context-lost')=>{teardown();world.dataset.archivesPbrError=reason;setState('fallback');};
 async function begin(){
  const token=++epoch;setState('loading');
  controller=new AbortController();const signal=controller.signal;
  canvas=documentRef.createElement('canvas');canvas.id='archivesPbrCanvas';canvas.setAttribute('aria-hidden','true');canvas.style.pointerEvents='none';canvas.hidden=true;
  world.parentNode.insertBefore(canvas,overlay);
  try{
   const url=new URL('./realism/archives/manifest.json',import.meta.url);
   const response=await fetcher(url,{signal,credentials:'same-origin',redirect:'error'});
   if(!response.ok)throw Error('manifest unavailable');const manifest=await response.json();
   if(token!==epoch||closed)return;
   const mod=await importRenderer();
   if(token!==epoch||closed)return;
   const candidate=await mod.createArchivesRenderer(canvas,new URL('./archives-pbr.glb',url),manifest,signal,()=>{if(token===epoch&&!closed)failed('context-lost');});
   if(token!==epoch||closed){candidate.dispose();return;}
   renderer=candidate;setState('ready');
  }catch(error){if(token===epoch&&!closed){console.warn('Archives PBR load fallback:',error?.message);failed('load');}}
 }
 return {
  frame(frame){
   if(!enabled||closed)return false;
   if(!frame){hide();if(state==='visible')setState('ready');return false;}
   if(state==='idle'){void begin();return false;}
   if(!renderer||state==='fallback')return false;
   try{
    if(width!==frame.width||height!==frame.height){width=frame.width;height=frame.height;renderer.resize(width,height,1);}
    const meshes=frame.makeMeshes();
    renderer.render({view:frame.view,projection:frame.projection,...meshes});
    if(!canvas||state==='fallback')return false;
    canvas.hidden=false;setState('visible');return true;
   }catch(error){console.warn('Archives PBR frame fallback:',error?.message);failed('render');return false;}
  },
  // Call when leaving archive zone: release the second GPU context.
  leave(){if(!enabled||closed)return;if(state!=='fallback'&&state!=='idle'){teardown();setState('idle');}},
  dispose(){closed=true;teardown();setState('disabled');}
 };
}
