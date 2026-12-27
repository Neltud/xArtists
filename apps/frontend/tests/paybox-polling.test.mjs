import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pollPayboxOrder } from '../src/lib/payboxPolling.mjs'

const pending = { status: 'redirected', server_confirmed: false, delivery_verified: false }
const paid = { status: 'paid', server_confirmed: true, delivery_verified: false }
const delivered = { ...paid, delivery_verified: true }

function fixture(statuses, opts = {}) {
  const seen = []
  let reads = 0
  let waits = 0
  const run = () => pollPayboxOrder({
    fetchStatus: async () => {
      const value = statuses[Math.min(reads++, statuses.length - 1)]
      if (value instanceof Error) throw value
      return value
    },
    onStatus: s => seen.push(s),
    wait: async () => { waits++ },
    isCancelled: () => false,
    ...opts,
  })
  return { run, seen, reads: () => reads, waits: () => waits }
}

test('payment confirmation remains pending until later delivery proof', async () => {
  const f = fixture([pending, paid, paid, delivered])
  assert.equal(await f.run(), 'terminal')
  assert.deepEqual(f.seen, [pending, paid, paid, delivered])
  assert.equal(f.reads(), 4)
})

test('verified payment without delivery uses bounded attempts, not early success', async () => {
  const f = fixture([paid], { maxAttempts: 3 })
  assert.equal(await f.run(), 'exhausted')
  assert.equal(f.reads(), 3)
  assert.equal(f.waits(), 2)
})

test('network error retries; refusal / cancellation stops polling', async () => {
  for (const status of ['refused', 'cancelled']) {
    const terminal = { ...pending, status }
    const f = fixture([new Error('offline'), terminal, delivered])
    assert.equal(await f.run(), 'terminal')
    assert.deepEqual(f.seen, [terminal])
    assert.equal(f.reads(), 2)
  }
})

test('a late response after wallet switch / unmount is ignored', async () => {
  let stop = false
  let seen = 0
  const result = await pollPayboxOrder({
    fetchStatus: async () => { stop = true; return delivered },
    onStatus: () => { seen++ },
    wait: async () => { assert.fail('must not wait') },
    isCancelled: () => stop,
  })
  assert.equal(result, 'stopped')
  assert.equal(seen, 0)
})

test('My Packs uses the server order query and the tested polling implementation', () => {
  const source = readFileSync(new URL('../src/pages/MyPacks.tsx', import.meta.url), 'utf8')
  assert.match(source, /params\.get\('order'\)/)
  assert.match(source, /await pollPayboxOrder\(\{/)
  assert.match(source, /fetchStatus: \(\) => fetchPayboxOrderStatus\(orderId,/)
})
