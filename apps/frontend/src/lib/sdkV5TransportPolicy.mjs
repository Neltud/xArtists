/** Explicit transport only; never retry a rejected, timed-out, ambiguous or partial send. */
export function chooseSdkV5Transport({mode,method,sessionAddress,connectedAddress,sdkAddress,sdkType}) {
  const valid = a=>typeof a==='string' && /^erd1[a-z0-9]{58}$/i.test(a);
  if (!valid(connectedAddress)) throw new Error('wallet_not_connected');
  if (method==='web_wallet' && (mode==='hook'||mode==='direct') && !sessionAddress) return 'hook';
  if (mode!=='hook' && (method==='xportal'||method==='wallet_connect') && sessionAddress===connectedAddress) return 'wc';
  if (mode!=='hook' && method==='defi_wallet' && sdkType==='extension' && sdkAddress===connectedAddress) return 'sdk';
  if (mode!=='hook' && method==='xportal' && sdkType==='webview' && sdkAddress===connectedAddress && !sessionAddress) return 'sdk';
  throw new Error('wallet_transport_unverified');
}
export async function sdkV5SendOnce({transport, handlers}) {
  const send=handlers[transport];
  if (typeof send!=='function') throw new Error('wallet_transport_unavailable');
  // No catch/fallback: an exception after starting the call may be ambiguous.
  const result=await send();
  if (!result || typeof result.sessionId!=='string' || !result.sessionId) throw new Error('submission_unconfirmed');
  return result;
}
