import {createMuseumPass,withoutMuseumSpan} from './city-museum-pass.mjs';
export function createMuseumSession({canvas,enabled,createPass=createMuseumPass}){
 let epoch=0,state=enabled?'idle':'disabled',pending=null,pass=null,activeTier=null,failedTier=null,closed=false;
 const report=(s,triangles=0)=>{state=s;canvas.dataset.museumPbr=s;canvas.dataset.museumPbrTriangles=String(triangles);};report(state);
 const teardown=()=>{epoch++;pending?.abort();pending=null;pass?.dispose();pass=null;activeTier=null;};
 async function load(gl,tier){const id=++epoch,controller=new AbortController();pending=controller;activeTier=tier;report('loading');try{const candidate=await createPass(gl,tier,{signal:controller.signal});if(id!==epoch||closed){candidate.dispose();return}pass=candidate;pending=null;report('ready');}catch(e){if(id===epoch&&!closed){failedTier=tier;pending=null;activeTier=null;report('fallback');}}}
 return {ranges({gl,ranges,count,span,eligible,tier,frame,onDrawFailure}){if(!enabled||closed)return ranges;if(!eligible||!span){if(pass||pending)teardown();report('idle');return ranges;}if(tier!==activeTier&&(pending||pass))teardown();if(failedTier===tier){report('fallback');return ranges}if(!pass&&!pending){void load(gl,tier);return ranges}if(!pass)return ranges;
   try{if(!pass.draw(frame))throw Error('draw failed');report('visible',pass.triangles);return withoutMuseumSpan(ranges,count,span)}catch{teardown();failedTier=tier;report('fallback');onDrawFailure?.();return ranges}},reset(){teardown();failedTier=null;if(!closed)report(enabled?'idle':'disabled')},dispose(){closed=true;teardown();report('disabled')}};
}
