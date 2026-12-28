import { Address, Transaction } from '@multiversx/sdk-core'
import { mainnetBatchAllowed } from './liveNetwork.mjs'
import { validateXPortalSignBatch, validateXPortalSignedBatch } from './xportalSignGuards.mjs'

/** Candidate v15 wire shape; no network, signing or broadcasting side effect. */
export function sdkV5Signables(drafts: unknown[], address: string, nonce: number): Transaction[] {
  if (!mainnetBatchAllowed(drafts)) throw new TypeError('xportal_invalid_sign_batch')
  const sender = Address.newFromBech32(address)
  const checked = validateXPortalSignBatch(drafts as Parameters<typeof validateXPortalSignBatch>[0], address, nonce) as Array<{
    receiver: string; value?: string; gasLimit?: string | number; data?: string
  }>
  return checked.map((draft, index) => new Transaction({
    sender, receiver: Address.newFromBech32(draft.receiver), nonce: BigInt(nonce + index),
    value: BigInt(draft.value ?? '0'), gasLimit: BigInt(draft.gasLimit ?? 12000000),
    chainID: '1', data: new TextEncoder().encode(draft.data ?? ''),
  }))
}

/** Capture every unsigned field before calling a wallet which may mutate in place. */
function unsignedWire(tx: Transaction): string {
  const wire = tx.toPlainObject()
  const { signature: _signature, guardianSignature: _guardian, relayerSignature: _relayer, ...unsigned } = wire
  return JSON.stringify(unsigned)
}
export function sdkV5ExpectedWire(txs: Transaction[]): string[] { return txs.map(unsignedWire) }
export function sdkV5CheckSignedBatch(signed: unknown, expected: string[]): Transaction[] {
  validateXPortalSignedBatch(signed as unknown[], expected.length)
  const batch=signed as Transaction[]
  if (batch.some((tx,index) => !(tx instanceof Transaction) || unsignedWire(tx)!==expected[index] || !/^[0-9a-f]{128}$/i.test(tx.toPlainObject().signature??''))) {
    throw new TypeError('xportal_invalid_signed_payload')
  }
  return batch
}
