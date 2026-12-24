export const PAIR_URL:string
export const MEX:string
export const HUB:string
export interface Pair {id:string;address:string;baseId:string;quoteId:string;basePrice:number;quotePrice:number;basePrevious24hPrice:number;quotePrevious24hPrice:number;totalValue:number;volume24h:number}
export interface Replay {startUsd:number;holdUsd:number;grossUsd:number;netUsd:number;costUsd:number;deltaVsHoldUsd:number;netMex:number;swaps:number;gasExceedsValue:boolean}
export function normalizePairs(raw:unknown):Pair[]
export function routeFor(rows:Pair[],target:string):Pair[]|null
export function replay24h(route:Pair[],target:string,capital:number,feeBps:number,slippageBps:number,gasUsd:number):Replay
