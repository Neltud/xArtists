export type RentalPlacement = 'gallery_wall' | 'advertising'
export type RentalEligibilityResult =
  | {status:'closed'|'auth_required'|'not_holder'|'unavailable'}
  | {status:'eligible',checkedAt:number,draft:{placement:RentalPlacement,status:'not_reserved'}}
export function rentalEligibilityBase(value:unknown,allowDev?:boolean):string|null
export function rentalEligibilityResponse(code:number,row:unknown,placement:RentalPlacement,now?:number):RentalEligibilityResult
export function requestRentalEligibility(options:{base:string;allowDev?:boolean;placement:RentalPlacement;
  token:string;request?:typeof fetch;signal?:AbortSignal}):Promise<RentalEligibilityResult>
