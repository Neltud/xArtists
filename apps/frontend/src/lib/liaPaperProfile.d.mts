export type PaperStatus='idle'|'running'|'paused'|'stopped'
export type PaperProfileResult={status:'not_found'|'unavailable'}|{status:'ready';publishedAt:string;snapshot:{status:PaperStatus;initialMexAtomic:string;freeMexAtomic:string;lockedMexAtomic:string;realizedMexAtomic:string;assumedCostMexAtomic:string;position:{asset:'EGLD'|'HTM';quantityAtomic:string;basisMexAtomic:string}|null;journal:{reason:string;at:string;status:PaperStatus}[]}}
export function fetchLiaPaperProfile(args:{accountId:string;authBase:string;apiBase:string;fetchImpl?:typeof fetch}):Promise<PaperProfileResult>
export function displayMex(raw:string):string
