// A successful HTTP read or build time is not proof of data freshness.
const UTC=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
export function artifactTimestamp(raw,now=Date.now()){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const value=raw.updated??raw.updated_at??raw.timestamp??raw.ts??raw.generated_at;
 if(typeof value!=='string'||!UTC.test(value))return null;
 const at=Date.parse(value);
 return Number.isFinite(at)&&Number.isFinite(now)&&at>0&&at<=now&&new Date(at).toISOString().slice(0,19)===value.slice(0,19)?at:null;
}
export function artifactFreshness(raw,now=Date.now(),ttl=15*60*1000){
 const at=artifactTimestamp(raw,now);
 return {at,state:at===null?'unavailable':now-at>=ttl?'stale':'dated'};
}
export function archiveDate(raw,now=Date.now()){
 const at=artifactTimestamp(raw,now);return at===null?null:new Date(at).toISOString();
}
