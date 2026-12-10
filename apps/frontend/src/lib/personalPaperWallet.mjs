// Read-only capital checks. No signer, order, custody or live-trading switch.
export const MEX_ID = 'MEX-455c57'
export const SCALE = 10n ** 18n
export function parseMex(value) {
  if (typeof value !== 'string' || !/^\d{1,24}(\.\d{1,18})?$/.test(value)) throw new Error('Montant MEX invalide')
  const [whole, fraction = ''] = value.split('.')
  return BigInt(whole) * SCALE + BigInt(fraction.padEnd(18, '0'))
}
export function readAtomic(value) {
  if (typeof value !== 'string' || !/^\d{1,60}$/.test(value)) throw new Error('Solde non vérifiable')
  return BigInt(value)
}
export function validateSnapshot(address, account, token) {
  if (!account || account.address !== address || !token || token.identifier !== MEX_ID || token.decimals !== 18) throw new Error('Réponse MultiversX incohérente')
  const mex = readAtomic(token.balance), egld = readAtomic(account.balance)
  const price = typeof token.price === 'number' && Number.isFinite(token.price) && token.price > 0 ? token.price : null
  return { mex, egld, price, guarded: account.isGuarded === true }
}
export function capitalCheck(amount, balance) {
  return amount > 0n && amount <= balance
}
export function feeScenario(capital, bps) {
  if (capital <= 0n || !Number.isInteger(bps) || bps < 0 || bps >= 10000) throw new Error('Hypothèse invalide')
  const rate = 10000n - BigInt(bps)
  const remaining = capital * rate * rate / 100000000n
  return { remaining, loss: capital - remaining }
}
export function formatAtomic(amount, digits = 6) {
  const whole = amount / SCALE
  const fraction = (amount % SCALE).toString().padStart(18, '0').slice(0, digits)
  return whole.toLocaleString('fr-FR') + (digits ? ',' + fraction : '')
}
