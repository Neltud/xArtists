export const MEX_ID: string
export const SCALE: bigint
export function parseMex(value: string): bigint
export function readAtomic(value: unknown): bigint
export interface PaperSnapshot { mex: bigint; egld: bigint; price: number | null; guarded: boolean }
export function validateSnapshot(address: string, account: unknown, token: unknown): PaperSnapshot
export function capitalCheck(amount: bigint, balance: bigint): boolean
export function feeScenario(capital: bigint, bps: number): { remaining: bigint; loss: bigint }
export function formatAtomic(amount: bigint, digits?: number): string
