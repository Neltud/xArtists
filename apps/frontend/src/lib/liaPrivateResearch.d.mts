export type ResearchRow={mint:string;pool:string;name:string;liquidity:number|null;cap:number|null;fdv:number|null;change:number|null;status:string;collectedAt:string;source:string};
export function parsePrivateResearch(raw:unknown,now?:number):{rows:ResearchRow[];complete:boolean};
