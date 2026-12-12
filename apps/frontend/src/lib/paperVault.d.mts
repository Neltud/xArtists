import type {Pair, Replay} from './esdtPaperReplay.mjs'
export const STORAGE_KEY:string
export interface Entry {id:number;asset:string;capital:number;fee:number;slippage:number;gas:number;collected:string;route:Pair[];result:Replay}
export interface Vault {schema:1;mode:'paper-research';status:'idle'|'running'|'paused'|'stopped';capitalAtomic:string;entries:Entry[];updatedAt:string}
export function newVault(capital?:string):Vault
export function transition(vault:Vault,action:'start'|'pause'|'stop'):Vault
export function appendScenario(vault:Vault,entry:Omit<Entry,'id'|'result'>):Vault
export function restoreVault(raw:string|null):Vault
