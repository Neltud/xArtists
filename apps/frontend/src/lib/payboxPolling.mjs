/**
 * Bounded, read-only My Packs polling. Payment alone is not delivery.
 * Dependencies are injectable so delayed delivery and cancellation are testable offline.
 */
export async function pollPayboxOrder({ fetchStatus, onStatus, wait, isCancelled, maxAttempts = 12 }) {
  for (let i = 0; i < maxAttempts; i++) {
    if (isCancelled()) return 'stopped'
    let status
    try {
      status = await fetchStatus()
    } catch {
      // Transient failures are retried within the existing attempt budget.
    }
    if (isCancelled()) return 'stopped'
    if (status) {
      onStatus(status)
      const delivered = status.server_confirmed === true && status.delivery_verified === true
      const closed = status.status === 'refused' || status.status === 'cancelled'
      if (delivered || closed) return 'terminal'
    }
    if (i + 1 < maxAttempts) await wait()
  }
  return isCancelled() ? 'stopped' : 'exhausted'
}
