/** Generic campaign projections: no geography, story content or external data.
 * Coordinates are optional in a private pack. This module never fabricates them. */
export function campaignAtlas(pack,state){
 const cleared=new Set(state.cleared), current=pack.missions[state.missionIndex]?.stages[state.stageIndex]?.id;
 const groups=new Map(), locations=new Map(), missions=[];
 for(const [mi,m] of pack.missions.entries()){
  let completed=0;const passages=[];
  for(const [si,st] of m.stages.entries()){
   const scene=pack.scenes[st.set],done=cleared.has(st.id),active=st.id===current;
   const visit={missionId:m.id,missionIndex:mi,stageIndex:si,stageId:st.id,set:st.set,title:st.title,done,active};
   if(done)completed++;passages.push(visit);
   const region=scene.atlasRegion||scene.region||'Unspecified';
   if(!groups.has(region))groups.set(region,{region,locations:[],total:0,completed:0,proposed:scene.atlasPlacement?.kind==='proposed'});
   const group=groups.get(region);group.total++;if(done)group.completed++;
   if(!locations.has(st.set)){
    const location={id:st.set,title:scene.title||st.title,region,sourceRegion:scene.region||'Unspecified',placement:scene.atlasPlacement||null,visits:[],completed:0,active:false};
    locations.set(st.set,location);group.locations.push(location);
   }
   const l=locations.get(st.set);l.visits.push(visit);if(done)l.completed++;if(active)l.active=true;
  }
  missions.push({id:m.id,title:m.title,completed,total:m.stages.length,passages});
 }
 return {groups:[...groups.values()],locations:[...locations.values()],missions,completed:missions.reduce((n,m)=>n+m.completed,0),total:missions.reduce((n,m)=>n+m.total,0)};
}
export function campaignJournal(pack,state){
 const cleared=new Set(state.cleared),entries=[];
 for(const [mi,m] of pack.missions.entries())for(const [si,st] of m.stages.entries()){
  const complete=cleared.has(st.id),active=mi===state.missionIndex&&si===state.stageIndex;
  const count=complete?st.tasks.length:active?state.taskIndex:0;
  for(const t of st.tasks.slice(0,count))if(t.kind==='collect')entries.push({id:st.id+':'+t.id,missionId:m.id,stageId:st.id,set:st.set,location:pack.scenes[st.set].title||st.title,title:t.evidence.title,note:t.evidence.note});
 }
 return entries;
}
export function preserveCampaignProgress(previous,next){return {...next,cleared:[...new Set(previous.cleared)]};}
