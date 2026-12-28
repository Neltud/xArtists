// Browser-test-only observer. Playwright serializes this self-contained
// function into the real page; no timer, app-state, DOM or input injection.
export function installNpcAtlasObserver({id,label,maxSamples=2048}){
 const detail=document.getElementById('cityAtlasDetail'),canvas=document.getElementById('cityAtlasCanvas'),
  panel=document.getElementById('cityAtlasPanel'),selector=document.getElementById('cityAtlasResident'),
  follow=document.getElementById('cityAtlasFollow'),people=document.getElementById('cityAtlasPeople'),summary=document.getElementById('cityAtlasSummary');
 if(!detail||!canvas||!panel||!selector||!follow||!people||!summary)throw Error('Missing native atlas controls');
 if(window.__npcAtlasObserver)throw Error('Observer already installed');
 const proof={samples:[],walkEvidence:null,restEvidence:null,captures:[],issues:[],finished:false};
 let last=-Infinity,previous=null,walkStart=null,restStart=null,restCount=0,observer;
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const box=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};
 const within=(a,b)=>a.width>0&&a.height>0&&a.x>=b.x-2&&a.y>=b.y-2&&a.x+a.width<=b.x+b.width+2&&a.y+a.height<=b.y+b.height+2;
 function detailVisibility(){
  const r=box(detail),p=box(panel),v={x:0,y:0,width:window.innerWidth,height:window.innerHeight},style=getComputedStyle(detail);
  const target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  return {visible:!panel.hidden&&style.display!=='none'&&style.visibility!=='hidden'&&Number(style.opacity)>0&&within(r,p)&&within(r,v)&&!!target&&(target===detail||detail.contains(target)),detail:r,panel:p,viewport:v};
 }
 function read(){
  const d=detail.dataset;
  if(!d.residentId)return null;
  return {id:d.residentId,at:Number(d.observedAt),x:Number(d.observedX),z:Number(d.observedZ),
   moving:d.observedMoving==='true',trail:Number(d.observedTrailSize),text:detail.textContent,
   selected:selector.value,follow:follow.checked,people:people.checked,summary:summary.textContent};
 }
 function stop(){observer?.disconnect();proof.finished=true;}
 function fail(message){proof.issues.push(message);stop();}
 function capture(phase,row){
  // The actual atlas draws before updating data-observed-at. MutationObserver
  // runs after that synchronous render; native pixels, visible DOM and exact
  // selected identity are read in this SAME browser callback. No compositor
  // screenshot is made here, so there is no 100s sampling hole or phase race.
  const visibility=detailVisibility(),cr=box(canvas);
  if(!visibility.visible)return null;
  const ctx=canvas.getContext('2d'),x=Math.floor(canvas.width/2),y=Math.floor(canvas.height/2);
  if(!ctx||canvas.width<9||canvas.height<9||cr.width<=0||cr.height<=0)return null;
  const pixel=ctx.getImageData(x-4,y-4,9,9).data;let cyan=0;
  for(let i=0;i<pixel.length;i+=4)if(Math.abs(pixel[i]-141)<12&&Math.abs(pixel[i+1]-231)<12&&pixel[i+2]>=243&&pixel[i+3]>=240)cyan++;
  if(cyan<15)return null;
  const png=canvas.toDataURL('image/png'),after=read();
  if(!png.startsWith('data:image/png;base64,')||!after||after.id!==row.id||after.at!==row.at||after.x!==row.x||after.z!==row.z||after.moving!==row.moving||after.text!==row.text)return null;
  return {phase,sample:row,after,marker:{cyan,width:canvas.width,height:canvas.height,displayWidth:cr.width,displayHeight:cr.height},
   detailVisibility:visibility,canvasFullyVisible:within(cr,visibility.panel)&&within(cr,visibility.viewport),png};
 }
 function observe(){
  if(proof.finished)return;
  try{
   const row=read();
   if(!row||row.id!==id||row.selected!==id||!row.follow||!row.people||!row.summary.endsWith('simulation locale'))return fail('Tracked identity/follow/active simulation lost');
   if(!Number.isFinite(row.at)||!Number.isFinite(row.x)||!Number.isFinite(row.z)||!Number.isInteger(row.trail)||row.trail<0||row.trail>24)return fail('Invalid native observation');
   if(row.at<last)return fail('Native observation timestamp regressed');
   if(row.at===last)return; // same DOM update; polling it cannot count as a pause sample
   const m=row.text.match(/ : X (-?\d+\.\d) \/ Z (-?\d+\.\d) · (en déplacement|immobile)$/);
   if(!row.text.includes(label)||!m||Math.abs(Number(m[1])-row.x)>.051||Math.abs(Number(m[2])-row.z)>.051||m[3]!== (row.moving?'en déplacement':'immobile'))return fail('Native visible coordinate/gait disagrees with observation');
   last=row.at;const index=proof.samples.length;proof.samples.push(row);
   if(row.moving){
    restStart=null;restCount=0;
    if(!previous?.moving||walkStart===null)walkStart=index;
    if(!proof.walkEvidence&&dist(proof.samples[walkStart],row)>=.35&&row.trail>=2){
     const c=capture('movement',row);
     if(c){proof.walkEvidence={firstIndex:walkStart,lastIndex:index,first:proof.samples[walkStart],last:row,displacement:dist(proof.samples[walkStart],row)};proof.captures.push(c);}
    }
   }else{
    walkStart=null;
    if(restStart===null||dist(proof.samples[restStart],row)>.025){restStart=index;restCount=1}else restCount++;
    if(!proof.restEvidence&&restCount>=3&&row.at-proof.samples[restStart].at>=550){
     const c=capture('pause',row);
     if(c){proof.restEvidence={firstIndex:restStart,lastIndex:index,first:proof.samples[restStart],last:row,observations:restCount,displacement:dist(proof.samples[restStart],row)};proof.captures.push(c);}
    }
   }
   previous=row;
   if(proof.walkEvidence&&proof.restEvidence)stop();
   else if(proof.samples.length>=maxSamples)fail('Bounded native observation buffer exhausted');
  }catch(e){fail(String(e?.message||e));}
 }
 observer=new MutationObserver(observe);
 // Every new accepted atlas draw publishes this exact attribute. A draw can
 // set several attributes synchronously; the callback sees the complete row.
 observer.observe(detail,{attributes:true,attributeFilter:['data-observed-at','data-resident-id']});
 Object.defineProperty(window,'__npcAtlasObserver',{value:{proof,stop},configurable:true});
 observe();
}
