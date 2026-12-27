const api = 'https://api.multiversx.com'
const gateway = 'https://gateway.multiversx.com'
const alphabet = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l'
const generators = [0x3b6a57b2,0x26508e6d,0x1ea119fa,0x3d4233dd,0x2a1462b3]

// Bech32, fixed erd prefix and 32-byte payload with four zero padding bits.
export function validAddress(value) {
  if (typeof value !== 'string' || value.length !== 62 || !value.startsWith('erd1')) return false
  let check = 1
  const words = [...value.slice(4)].map(char => alphabet.indexOf(char))
  if (words.includes(-1) || (words[51] & 15)) return false
  for (const word of [3,3,3,0,5,18,4,...words]) {
    const high = check >>> 25
    check = ((check & 0x1ffffff) << 5) ^ word
    generators.forEach((g,i) => { if ((high >>> i) & 1) check ^= g })
  }
  return check === 1
}

async function read(url, signal) {
  const res = await fetch(url, {signal, cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'})
  if (!res.ok) throw Error('HTTP ' + res.status)
  return res.json()
}

export async function resolve(input, signal) {
  const value = input.trim().toLowerCase()
  if (validAddress(value)) return value
  const name = value.replace(/^@/, '').replace(/\.elrond$/, '')
  if (value.startsWith('erd1') || !/^[a-z0-9]{3,30}$/.test(name))
    throw Error('input')
  const result = await read(api + '/usernames/' + name, signal)
  if (!validAddress(result?.address)) throw Error('name')
  return result.address
}

const epoch = n => Number.isSafeInteger(n) && n >= 0
export function decode(reply, current) {
  const data = reply?.data?.guardianData
  if (reply?.code !== 'successful' || reply.error || typeof data?.guarded !== 'boolean'
      || (data.guarded && !data.activeGuardian)) throw Error('unknown')
  const active = data.activeGuardian, pending = data.pendingGuardian
  for (const g of [active,pending]) {
    if (g != null && (!validAddress(g.address) || !epoch(g.activationEpoch))) throw Error('unknown')
  }
  return {guarded:data.guarded, active:active?.address, pending:pending?.address,
    activation:pending?.activationEpoch,
    remaining:pending && epoch(current) ? Math.max(0,pending.activationEpoch-current) : null}
}

export async function inspect(address, signal) {
  if (!validAddress(address)) throw Error('input')
  const reply = await read(gateway + '/address/' + address + '/guardian-data', signal)
  if (!reply?.data?.guardianData?.pendingGuardian) return decode(reply)
  const network = await read(gateway + '/network/status/4294967295', signal).catch(() => null)
  return decode(reply, network?.code === 'successful' ? network.data?.status?.erd_epoch_number : null)
}

export function egld(value) {
  if (typeof value !== 'string' || !/^\d{1,80}$/.test(value)) throw Error('amount')
  const units = BigInt(value)
  const whole = (units / 10n**18n).toLocaleString('fr-FR')
  const part = value.padStart(19,'0').slice(-18).replace(/0+$/, '')
  return whole + (part ? ',' + part : '') + ' EGLD'
}

export async function radar(mode, signal) {
  const top = mode === 'accounts'
  const rows = await read(api + (top ? '/accounts?size=30&sort=balance&order=desc&isSmartContract=false'
    : '/transactions?size=100&status=success&order=desc'), signal)
  if (!Array.isArray(rows)) throw Error('radar')
  if (top) return rows.slice(0,30).map(row => {
    if (!validAddress(row.address)) throw Error('address')
    return {path:'accounts/'+row.address, label:row.address, units:row.balance, amount:egld(row.balance)}
  })
  return rows.filter(row => row?.status === 'success' && /^[a-f0-9]{64}$/.test(row.txHash)
    && epoch(row.timestamp) && typeof row.value === 'string' && /^\d{1,80}$/.test(row.value)
    && BigInt(row.value) >= 100n * 10n**18n)
    .map(row => ({path:'transactions/'+row.txHash, label:row.txHash, units:row.value, amount:egld(row.value), time:row.timestamp}))
}
