export function chooseSdkV5Transport(args:{mode:string;method:string|null;sessionAddress?:string|null;connectedAddress?:string|null;sdkAddress?:string|null;sdkType?:string|null}):'wc'|'sdk'|'hook'
export function sdkV5SendOnce<T extends {sessionId?:string}>(args:{transport:'wc'|'sdk'|'hook';handlers:Partial<Record<'wc'|'sdk'|'hook',()=>Promise<T|null>>>}):Promise<T>
