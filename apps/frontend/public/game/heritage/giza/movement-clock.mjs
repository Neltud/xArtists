// Fixed maximum simulation substep. Keep real elapsed time for ordinary
// low-render-FPS frames; drop any excess beyond the safe catch-up budget.
// No backlog, pose edits, input generation, or interaction credit.
const EPS=1e-10;
export function createMovementClock({maxElapsed=.3,maxStep=.05}={}){
 if(!Number.isFinite(maxElapsed)||maxElapsed<.25||maxElapsed>.35||!Number.isFinite(maxStep)||maxStep<=0||maxStep>.05)throw TypeError('invalid movement clock budget');
 let previous=null,wasActive=false,totalDropped=0,totalSimulated=0,last=Object.freeze({rawSeconds:0,budgetSeconds:0,simulatedSeconds:0,droppedSeconds:0,steps:0});
 function reset(now=null){previous=Number.isFinite(now)?now:null;wasActive=false;}
 // A trusted new input/changed direction may bound the interval to event
 // time. Does not create input, resume a paused frame, or accumulate time.
 function cutInterval(now){if(Number.isFinite(now)&&previous!==null&&now>previous)previous=now;}
 function frame(now,{active=false,step=()=>{}}={}){
  if(!Number.isFinite(now)||typeof step!=='function')throw TypeError('invalid movement frame');
  const raw=previous===null?0:Math.max(0,(now-previous)/1000);
  // A non-monotonic timestamp cannot expand the next frame budget.
  if(previous===null||now>=previous)previous=now;
  const budget=active&&wasActive?Math.min(maxElapsed,raw):0;
  let left=budget,simulated=0,steps=0;
  while(left>EPS){const dt=Math.min(maxStep,left),continued=step(dt);simulated+=dt;steps++;left-=dt;if(continued===false)break;}
  wasActive=!!active;
  const dropped=Math.max(0,raw-simulated);
  totalDropped+=dropped;totalSimulated+=simulated;
  last=Object.freeze({rawSeconds:raw,budgetSeconds:budget,simulatedSeconds:simulated,droppedSeconds:dropped,steps});
  return last;
 }
 const snapshot=()=>Object.freeze({...last,totalDroppedSeconds:totalDropped,totalSimulatedSeconds:totalSimulated,maxElapsed,maxStep});
 return Object.freeze({frame,reset,cutInterval,snapshot});
}
export function movementTelemetry(clock){const r=clock.snapshot();return {
 movementRawMs:String(Math.round(r.rawSeconds*1000)),
 movementSimulatedMs:String(Math.round(r.simulatedSeconds*1000)),
 movementDroppedMs:String(Math.round(r.droppedSeconds*1000)),
 movementSteps:String(r.steps),
 movementTotalDroppedMs:String(Math.round(r.totalDroppedSeconds*1000)),
 movementMaxStepMs:String(Math.round(r.maxStep*1000)),
 movementMaxCatchupMs:String(Math.round(r.maxElapsed*1000))
};}
