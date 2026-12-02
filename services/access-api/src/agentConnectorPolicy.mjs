// Proposed agent gateway policy. This is a pure guard, not an installed MCP proxy.
// A future proxy must enforce it at invocation and independently authorize the wallet.
const readOnly=Object.freeze({
  paybox:Object.freeze(['get_portfolio']),
  moonpay:Object.freeze(['token_balance_list']),
})
export function agentConnectorAllowed(provider,tool) {
 return typeof provider==='string' && typeof tool==='string' &&
   Object.hasOwn(readOnly,provider) && readOnly[provider].includes(tool)
}
