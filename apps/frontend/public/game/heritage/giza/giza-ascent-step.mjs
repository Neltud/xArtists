// Fixed-substep adapter for the existing virtual course state; no change to
// measured levels, transition duration, collision/geometry or virtual route.
// Direction is only supplied on the first substep of each renderer frame.
// A completed course ends the frame's simulation budget: remainder cannot
// initiate an additional course without a subsequent held-input frame.
export function stepGizaAscent(ascent,direction,dt,{allowRequest=false}={}){
 if(!ascent||typeof ascent.snapshot!=='function'||![0,1,-1].includes(direction)||!Number.isFinite(dt)||dt<=0||dt>.045000001)return null;
 let q=ascent.snapshot();
 if(!q.moving&&allowRequest&&direction)ascent.request(direction);
 if(!ascent.snapshot().moving)return {snapshot:q,continued:false,changed:false};
 q=ascent.advance(dt);
 if(q.course===q.total&&!q.moving&&!q.summit){ascent.finishAtSummit();q=ascent.snapshot();}
 return {snapshot:q,continued:q.moving,changed:true};
}
