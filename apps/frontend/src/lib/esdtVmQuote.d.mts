export const RPC:string
export const CONFIG:string
export const MEX:string
export const WEGLD:string
export const USDC:string
export const POOLS:{address:string;base:string;quote:string}[]
export interface GasConfig {minPrice:number;minLimit:number;perByte:number;maxLimit:number;modifier:string;collectedAt:string}
export interface VmQuote {target:string;initial:string;output:string;decimals:number;startedAt:string;collectedAt:string;legs:{pool:string;from:string;to:string;input:string;output:string}[]}
export function decodeQuote(payload:unknown):bigint
export function quoteMex(amount:string,target:string,request?:typeof fetch):Promise<VmQuote>
export function readGasConfig(request?:typeof fetch):Promise<GasConfig>
export function gasBudget(config:GasConfig,limit:number,count:number):string
export function atomicText(value:string,decimals:number):string
