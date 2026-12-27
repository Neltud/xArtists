import { isIP } from 'node:net'
import { createHmac } from 'node:crypto'

// Only an already-authenticated infrastructure peer can assert the customer IP.
// Trusted proxy addresses and header replacement must be verified out-of-band.
export function canonicalIp(raw) {
  if (typeof raw !== 'string' || raw !== raw.trim() || raw.includes('%') || !isIP(raw)) return null
  if (isIP(raw) === 4) return raw
  let ip
  try { ip = new URL('http://[' + raw + ']/').hostname.slice(1, -1) } catch { return null }
  if (ip.startsWith('::ffff:')) {
    const [a,b] = ip.slice(7).split(':').map(x => parseInt(x, 16))
    if (Number.isFinite(a) && Number.isFinite(b)) return [a>>8,a&255,b>>8,b&255].join('.')
  }
  return ip
}
export function publicIp(raw) {
  const ip = canonicalIp(raw)
  if (!ip) return null
  if (isIP(ip) === 4) {
    const [a,b,c] = ip.split('.').map(Number)
    if (a===0||a===10||a===127||a>=224||a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&(b===168||b===0||b===88&&c===99)||a===100&&b>=64&&b<=127||a===198&&(b===18||b===19||b===51&&c===100)||a===203&&b===0&&c===113) return null
    return ip
  }
  // Restrict to global unicast 2000::/3; exclude documentation and special blocks.
  const first = parseInt(ip.split(':')[0],16)
  if (!Number.isFinite(first) || first < 0x2000 || first > 0x3fff || ip.startsWith('2001:db8:') || ip.startsWith('2001:db8::') || ip.startsWith('2001::') || ip.startsWith('2001:0:') || ip.startsWith('2001:2:') || ip.startsWith('2001:10:') || ip.startsWith('2001:20:') || ip.startsWith('2002:') || ip.startsWith('3fff:')) return null
  return ip
}
export function moonpayIpConfig(env = process.env) {
  const source = env.MOONPAY_IP_SOURCE || 'off'
  const raw = env.MOONPAY_TRUSTED_PROXY_IPS || ''
  const items = raw ? raw.split(',').map(s=>canonicalIp(s.trim())) : []
  const peers = items.every(Boolean) && items.length <= 32 ? new Set(items) : new Set()
  return { source, peers, ready: source === 'direct' || source === 'trusted-proxy' && peers.size > 0 }
}
export function resolveMoonpayIp(req, config) {
  const peer = canonicalIp(req?.socket?.remoteAddress)
  if (!config?.ready || !peer) return null
  if (config.source === 'direct') return publicIp(peer)
  if (config.source !== 'trusted-proxy' || !config.peers.has(peer)) return null
  // Node merges duplicate headers into comma-delimited values. Reject any such value.
  const ip = req.headers?.['true-client-ip']
  return publicIp(ip)
}
export function appendMoonpayIpHash(raw, secret, ip) {
  const valid = publicIp(ip)
  if (!valid) throw Object.assign(new Error('moonpay_client_ip_unverified'), {statusCode:503})
  if (new URL(raw).searchParams.has('allowedIpAddress')) throw new Error('client_ip_hash_forbidden')
  return raw + '&allowedIpAddress=' + encodeURIComponent(createHmac('sha256', secret).update(valid).digest('base64'))
}
