/** Verify exact original bytes; permit only the two server-generated fields. */
export function isBoundMoonPayResponse(unsigned, value) {
  if (typeof value !== 'string') return false
  const prefix = `${unsigned}&allowedIpAddress=`
  if (!value.startsWith(prefix)) return false
  const parts = value.slice(prefix.length).split('&signature=')
  if (parts.length !== 2) return false
  return parts.every(part => {
    try {
      const decoded = decodeURIComponent(part)
      return /^[A-Za-z0-9+/]{43}=$/.test(decoded) && encodeURIComponent(decoded) === part
    } catch { return false }
  })
}

