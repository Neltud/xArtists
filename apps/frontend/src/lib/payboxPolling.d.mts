import type { PayboxOrderResult } from './paybox'
export function pollPayboxOrder(options: {
  fetchStatus: () => Promise<PayboxOrderResult>
  onStatus: (status: PayboxOrderResult) => void
  wait: () => Promise<unknown>
  isCancelled: () => boolean
  maxAttempts?: number
}): Promise<'stopped' | 'terminal' | 'exhausted'>
