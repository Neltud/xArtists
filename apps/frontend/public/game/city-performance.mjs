// Bounded deterministic timing and adaptive render scale, independent of wallet or network.
export const STEP=1/120;
export const AUTO_TARGET_FPS=50;
export const AUTO_TARGET_FRAME_MS=1000/AUTO_TARGET_FPS;
export function advanceClock(previous,now,carry=0){
 // Keep wall-clock frame time separate from the bounded simulation delta.
 const frameMs=previous?Math.max(0,now-previous):0;
 const dt=Math.min(.1,frameMs/1000);
 const total=Math.min(.1,Math.max(0,carry)+dt),steps=Math.floor((total+1e-10)/STEP);
 return {frameMs,dt,steps,carry:Math.max(0,total-steps*STEP)};
}
export function approachVelocity(value,target,rate,dt){return value+(target-value)*(1-Math.exp(-rate*Math.max(0,dt)))}
export function approachAngle(value,target,rate,dt){return value+Math.atan2(Math.sin(target-value),Math.cos(target-value))*(1-Math.exp(-rate*Math.max(0,dt)))}
export function renderSize(width,height,dpr,scale){
 const w=Math.max(1,width||960),h=Math.max(1,height||600),factor=Math.min(Math.max(1,dpr||1),1.75)*Math.max(.5,Math.min(1,scale||1)),cap=Math.min(1,1920/(w*factor),1200/(h*factor));
 return {width:Math.max(1,Math.round(w*factor*cap)),height:Math.max(1,Math.round(h*factor*cap))}
}
export function nextScale(scale,meanMs,mode){
 if(mode==='quality')return 1;if(mode==='performance')return .65;
 // Aim for 50 fps in auto mode; preserve hysteresis and manual quality modes.
 if(meanMs>AUTO_TARGET_FRAME_MS)return Math.max(.55,scale-.1);
 if(meanMs<17)return Math.min(1,scale+.05);
 return scale;
}

// An overloaded software or mobile GPU can block inputs while waiting for the
// gradual two-second governor. Respond to genuinely measured severe frames
// immediately in Auto, leave manual Quality/Performance completely unchanged.
export function emergencyAutoScale(scale,frameMs,mode){
 if(mode!=='auto'||!Number.isFinite(frameMs)||frameMs<90)return scale;
 return Math.min(scale,frameMs>=250?.55:.70);
}
