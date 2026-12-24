export function artifactTimestamp(raw:unknown,now?:number):number|null
export function artifactFreshness(raw:unknown,now?:number,ttl?:number):{at:number|null;state:'unavailable'|'stale'|'dated'}
export function archiveDate(raw:unknown,now?:number):string|null
